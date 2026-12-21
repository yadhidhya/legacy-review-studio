"""Run configured single-file analyzers without executing submitted code."""
import asyncio
from dataclasses import dataclass
import json
import logging
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory, TemporaryFile
from threading import Lock
from time import monotonic
from xml.etree import ElementTree

from schemas.analysis_schema import StaticAnalysisResult, StaticFinding

logger = logging.getLogger(__name__)

MAX_SOURCE_BYTES = 200_000
MAX_REPORT_BYTES = 4_000_000
MAX_FINDINGS = 100
SCAN_TIMEOUT = 25
SCAN_LOCK = Lock()


@dataclass(frozen=True)
class Analyzer:
    engine: str
    executable: str
    suffix: str


ANALYZERS = {
    "java": Analyzer("PMD", "pmd", ".java"),
    "python": Analyzer("Ruff", "ruff", ".py"),
    "javascript": Analyzer("Biome", "biome", ".js"),
    "typescript": Analyzer("Biome", "biome", ".ts"),
    "go": Analyzer("Revive", "revive", ".go"),
    "c": Analyzer("ast-grep", "ast-grep", ".c"),
    "cpp": Analyzer("ast-grep", "ast-grep", ".cpp"),
    "rust": Analyzer("ast-grep", "ast-grep", ".rs"),
}

AST_LANGUAGES = {"c": "C", "cpp": "Cpp", "rust": "Rust"}
JSX_SUFFIX = {"javascript": ".jsx", "typescript": ".tsx"}
C_RULES = """
id: self-assignment
language: {language}
severity: warning
message: This assignment writes the same value back to the variable.
note: Remove the assignment or use the value that should be assigned.
rule:
  pattern: $NAME = $NAME
constraints:
  NAME:
    kind: identifier
---
id: self-comparison
language: {language}
severity: warning
message: The comparison uses the same variable on both sides.
note: Check whether one operand should be a different value.
rule:
  pattern: $NAME == $NAME
constraints:
  NAME:
    kind: identifier
"""
RUST_RULES = """
id: unchecked-unwrap
language: Rust
severity: warning
message: Calling unwrap can panic if the value is None or Err.
note: Handle the missing value or error explicitly.
rule:
  pattern: $VALUE.unwrap()
---
id: empty-loop
language: Rust
severity: warning
message: An empty loop can keep the CPU busy indefinitely.
note: Add a termination condition or use a blocking operation.
rule:
  pattern: loop {}
"""
REVIVE_CONFIG = """
ignore-generated-header = true
severity = "warning"
confidence = 0.8
[rule.empty-block]
[rule.unreachable-code]
[rule.redefines-builtin-id]
[rule.unused-parameter]
[rule.identical-branches]
"""


def _executable(analyzer: Analyzer):
    return shutil.which(analyzer.executable)


def readiness() -> str:
    ready = sum(bool(_executable(analyzer)) for analyzer in ANALYZERS.values())
    return f"ready ({ready}/{len(ANALYZERS)} languages)" if ready else "unavailable"


def _arguments(analyzer: Analyzer, language: str, filename: str, work: Path):
    if analyzer.engine == "PMD":
        return ["check", "-d", filename, "-R", "rulesets/java/quickstart.xml",
                "-f", "json", "--no-cache", "--threads", "1"], {0, 4}
    if analyzer.engine == "Ruff":
        return ["check", "--isolated", "--no-cache", "--select", "F,E9,B",
                "--output-format", "json", filename], {0, 1}
    if analyzer.engine == "Biome":
        (work / "biome.json").write_text('{"vcs":{"enabled":false},"linter":{"enabled":true,"rules":{"preset":"recommended"}}}', encoding="utf-8")
        return ["lint", "--config-path=biome.json", "--reporter=checkstyle", "--reporter-file=report.xml",
                "--max-diagnostics=100", filename], {0, 1}
    if analyzer.engine == "Revive":
        (work / "revive.toml").write_text(REVIVE_CONFIG, encoding="utf-8")
        return ["-config", "revive.toml", "-formatter", "json", filename], {0}

    rules = RUST_RULES if language == "rust" else C_RULES.format(language=AST_LANGUAGES[language])
    return ["scan", "--inline-rules", rules, "--json=compact", "--threads", "1", filename], {0, 1}


def _tool_environment(work: Path) -> dict[str, str]:
    env = {name: os.environ[name] for name in ("PATH", "PATHEXT", "SystemRoot", "WINDIR", "JAVA_HOME") if name in os.environ}
    return {
        **env,
        "HOME": str(work),
        "USERPROFILE": str(work),
        "TMPDIR": str(work),
        "TEMP": str(work),
        "TMP": str(work),
        "LANG": "C.UTF-8",
        "PMD_JAVA_OPTS": "-Xms16m -Xmx128m -XX:+UseSerialGC -XX:ActiveProcessorCount=1",
        "GOMAXPROCS": "1",
        "GOMEMLIMIT": "96MiB",
        "RAYON_NUM_THREADS": "1",
    }


def _diagnostics(engine: str, report):
    if engine == "PMD":
        if report["processingErrors"] or report["configurationErrors"]:
            raise ValueError("PMD could not process the file")
        for file in report["files"]:
            for item in file["violations"]:
                yield item["rule"], item["description"], "warning", item["beginline"], item["endline"]
    elif engine == "Ruff":
        for item in report:
            yield item.get("code") or "syntax-error", item["message"], "error" if not item.get("code") else "warning", item["location"]["row"], item["end_location"]["row"]
    elif engine == "Biome":
        if report.tag != "checkstyle":
            raise ValueError("Invalid Biome report")
        for item in report.findall("./file/error"):
            yield item.get("source", "biome"), item.attrib["message"], item.get("severity", "warning"), int(item.get("line", 0)), None
    elif engine == "Revive":
        for item in report or []:
            position = item["Position"]
            yield item["RuleName"] or "go-syntax", item["Failure"], item.get("Severity", "warning"), position["Start"]["Line"], position["End"]["Line"]
    else:
        for item in report:
            position = item["range"]
            yield item["ruleId"], item["message"], item["severity"], position["start"]["line"] + 1, position["end"]["line"] + 1


def _scan(analyzer: Analyzer, executable: str, language: str, source: bytes, suffix: str) -> StaticAnalysisResult:
    if not SCAN_LOCK.acquire(timeout=5):
        return StaticAnalysisResult(engine=analyzer.engine, status="unavailable", message="The scanner is busy. Try again shortly.")

    started = monotonic()
    try:
        with TemporaryDirectory(prefix="lrs-static-") as directory, TemporaryFile() as stdout:
            work = Path(directory)
            filename = "source" + suffix
            (work / filename).write_bytes(source)
            args, accepted_codes = _arguments(analyzer, language, filename, work)
            process = subprocess.run(
                [executable, *args], cwd=work, env=_tool_environment(work),
                stdin=subprocess.DEVNULL, stdout=stdout, stderr=subprocess.DEVNULL,
                timeout=SCAN_TIMEOUT, check=False,
            )
            length = stdout.tell()
            if process.returncode not in accepted_codes or length > MAX_REPORT_BYTES:
                logger.warning("%s scan failed with exit code %s or exceeded report size.", analyzer.engine, process.returncode)
                raise ValueError("Unusable analyzer report")
            stdout.seek(0)
            if analyzer.engine == "Biome":
                report_file = work / "report.xml"
                if report_file.stat().st_size > MAX_REPORT_BYTES:
                    raise ValueError("Biome report exceeded size limit")
                report = ElementTree.parse(report_file).getroot()
            else:
                report = json.load(stdout)

        rows = list(_diagnostics(analyzer.engine, report))
        line_count = len(source.splitlines())
        findings = []
        for rule, message, severity, line, end in rows[:MAX_FINDINGS]:
            start = line if isinstance(line, int) and 1 <= line <= line_count else None
            end_line = end if start is not None and isinstance(end, int) and start <= end <= line_count else None
            findings.append(StaticFinding(
                rule=rule[:160], message=message[:1000],
                severity={"error": "error", "info": "info", "hint": "info"}.get(severity, "warning"),
                line=start, end_line=end_line,
            ))
        return StaticAnalysisResult(
            engine=analyzer.engine, status="completed", findings=findings,
            duration_seconds=round(monotonic() - started, 2),
            message=f"Showing the first {MAX_FINDINGS} findings." if len(rows) >= MAX_FINDINGS else None,
        )
    except subprocess.TimeoutExpired:
        return StaticAnalysisResult(engine=analyzer.engine, status="failed", message="The scanner timed out.")
    except (OSError, ValueError, KeyError, TypeError, AttributeError, ElementTree.ParseError):
        logger.warning("%s did not return a usable scan report.", analyzer.engine)
        return StaticAnalysisResult(engine=analyzer.engine, status="failed", message="The scanner could not analyze this file.")
    finally:
        SCAN_LOCK.release()


async def scan_source(language: str, source_code: str, filename: str = "") -> StaticAnalysisResult:
    analyzer = ANALYZERS[language]
    executable = _executable(analyzer)
    if not executable:
        return StaticAnalysisResult(engine=analyzer.engine, status="unavailable", message="This scanner is unavailable on this server.")
    source = source_code.encode("utf-8")
    if len(source) > MAX_SOURCE_BYTES:
        return StaticAnalysisResult(engine=analyzer.engine, status="unavailable", message="This scanner accepts files up to 200 KB.")
    jsx_suffix = JSX_SUFFIX.get(language)
    suffix = jsx_suffix if jsx_suffix and filename.lower().endswith(jsx_suffix) else analyzer.suffix
    return await asyncio.to_thread(_scan, analyzer, executable, language, source, suffix)
