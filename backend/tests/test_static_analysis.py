import shutil
import unittest
from unittest.mock import patch
from xml.etree import ElementTree

from services.static_analysis_service import ANALYZERS, _diagnostics, scan_source

SAMPLES = {
    "java": ("class Example { private int unused; }", "UnusedPrivateField"),
    "python": ("def calculate():\n    return misspelled\n", "F821"),
    "javascript": ("function calculate() { if (true) { return 1; } }\n", "lint/correctness/noConstantCondition"),
    "typescript": ("function calculate(): number { if (true) { return 1; } return 2; }\n", "lint/correctness/noConstantCondition"),
    "go": ("package demo\nfunc choose(flag bool) { if flag {} }\n", "empty-block"),
    "c": ("void reset(int count) { count = count; }\n", "self-assignment"),
    "cpp": ("void reset(int count) { count = count; }\n", "self-assignment"),
    "rust": ("fn get(value: Option<i32>) -> i32 { value.unwrap() }\n", "unchecked-unwrap"),
}


class StaticAnalysisTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_tool_is_not_reported_as_clean(self):
        with patch("services.static_analysis_service.shutil.which", return_value=None):
            result = await scan_source("python", SAMPLES["python"][0])
        self.assertEqual(result.status, "unavailable")
        self.assertEqual(result.findings, [])

    async def test_tool_failure_cannot_become_findings(self):
        with patch("services.static_analysis_service.shutil.which", return_value="ruff"), patch(
            "services.static_analysis_service.subprocess.run", side_effect=OSError("private detail")
        ):
            result = await scan_source("python", SAMPLES["python"][0])
        self.assertEqual(result.status, "failed")
        self.assertNotIn("private detail", result.model_dump_json())

    @unittest.skipUnless(shutil.which("biome"), "Biome is not installed")
    async def test_typescript_jsx_keeps_the_file_dialect(self):
        result = await scan_source("typescript", "export function render() { return <main />; }", "View.tsx")
        self.assertEqual(result.status, "completed")
        self.assertFalse(any(finding.rule.startswith("parse") for finding in result.findings))

    def test_biome_report_keeps_lines_and_severity(self):
        report = ElementTree.fromstring(
            '<checkstyle><file><error line="2" severity="error" message="Constant condition" '
            'source="lint/correctness/noConstantCondition"/></file></checkstyle>'
        )
        row, = _diagnostics("Biome", report)
        self.assertEqual(row[-3:], ("error", 2, None))


def scanner_test(language, source, rule):
    async def check(self):
        result = await scan_source(language, source)
        self.assertEqual(result.status, "completed", result)
        self.assertEqual(result.engine, ANALYZERS[language].engine)
        finding = next((finding for finding in result.findings if finding.rule == rule), None)
        self.assertIsNotNone(finding, result)
        self.assertIsNotNone(finding.line)

    executable = ANALYZERS[language].executable
    return unittest.skipUnless(shutil.which(executable), f"{executable} is not installed")(check)


for language, (source, rule) in SAMPLES.items():
    setattr(StaticAnalysisTests, f"test_real_{language}_findings", scanner_test(language, source, rule))
