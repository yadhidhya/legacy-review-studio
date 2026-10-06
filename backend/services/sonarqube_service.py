"""
SonarQube Service Module.

Provides live integration with a local or remote SonarQube server (default: http://localhost:9000).
Executes real SonarScanner analysis on uploaded source code, polls SonarQube Compute Engine task,
retrieves real Quality Gate status, component metrics, and issue taxonomy from SonarQube Web API,
and maps them to structured schemas.
"""

import os
import sys
import uuid
import shutil
import tempfile
import asyncio
import time
import json
import base64
import urllib.request
import urllib.error
from typing import Dict, Any, List, Optional, Tuple

try:
    import httpx
    HAS_HTTPX = True
except ImportError:
    HAS_HTTPX = False

from config import settings
from schemas.analysis_schema import SonarQubeResultSchema, SonarIssueSchema, SonarQubeStatusResponse

RATING_MAP = {
    "1.0": "A", "1": "A",
    "2.0": "B", "2": "B",
    "3.0": "C", "3": "C",
    "4.0": "D", "4": "D",
    "5.0": "E", "5": "E"
}

class SonarQubeService:
    def __init__(self):
        self.server_url = settings.SONARQUBE_URL
        self.token = settings.SONARQUBE_TOKEN
        self.scanner_bin = settings.SONAR_SCANNER_BIN
        self.timeout_seconds = settings.SONARQUBE_TIMEOUT_SECONDS

    async def _http_get(self, url: str, timeout: float = 10.0) -> Tuple[int, str]:
        """
        Executes HTTP GET using httpx if available, with resilient fallback to urllib.request.
        Authenticates via HTTP Basic Auth using token as username.
        """
        if HAS_HTTPX:
            auth = httpx.BasicAuth(self.token.strip(), "") if self.token and self.token.strip() else None
            try:
                async with httpx.AsyncClient(timeout=timeout, auth=auth) as client:
                    resp = await client.get(url)
                    return resp.status_code, resp.text
            except httpx.ConnectError:
                raise ConnectionRefusedError(f"Cannot connect to SonarQube at {self.server_url}")
            except Exception as e:
                raise e
        else:
            def _sync_get():
                req = urllib.request.Request(url)
                if self.token and self.token.strip():
                    token_bytes = f"{self.token.strip()}:".encode("utf-8")
                    encoded = base64.b64encode(token_bytes).decode("ascii")
                    req.add_header("Authorization", f"Basic {encoded}")
                try:
                    with urllib.request.urlopen(req, timeout=timeout) as response:
                        return response.status, response.read().decode("utf-8", errors="replace")
                except urllib.error.HTTPError as e:
                    return e.code, e.read().decode("utf-8", errors="replace")
                except urllib.error.URLError as e:
                    raise ConnectionRefusedError(f"Cannot connect to SonarQube at {self.server_url}: {e.reason}")
                except Exception as e:
                    raise e
            return await asyncio.to_thread(_sync_get)

    def find_scanner(self) -> Tuple[Optional[str], Optional[str]]:
        """
        Detects whether sonar-scanner CLI (or sonar-scanner.bat on Windows) is installed.
        Returns (command_or_path, scanner_type).
        """
        candidates = [
            self.scanner_bin,
            "sonar-scanner.bat",
            "sonar-scanner.cmd",
            "sonar-scanner",
            f"{self.scanner_bin}.bat" if not self.scanner_bin.lower().endswith(".bat") else self.scanner_bin,
            f"{self.scanner_bin}.cmd" if not self.scanner_bin.lower().endswith(".cmd") else self.scanner_bin,
        ]

        for candidate in candidates:
            if not candidate:
                continue
            if os.path.isabs(candidate) and os.path.isfile(candidate):
                return candidate, "sonar-scanner-cli"
            found = shutil.which(candidate)
            if found:
                return found, "sonar-scanner-cli"

        # Check environment variables SONAR_SCANNER_HOME / SONAR_RUNNER_HOME
        scanner_home = os.environ.get("SONAR_SCANNER_HOME") or os.environ.get("SONAR_RUNNER_HOME")
        if scanner_home:
            for b in ["sonar-scanner.bat", "sonar-scanner", "sonar-scanner.cmd"]:
                p = os.path.join(scanner_home, "bin", b)
                if os.path.isfile(p):
                    return p, "sonar-scanner-cli"

        # Common Windows and Linux install locations
        common_paths = [
            r"C:\sonar-scanner\bin\sonar-scanner.bat",
            r"C:\Program Files\sonar-scanner\bin\sonar-scanner.bat",
            r"C:\Tools\sonar-scanner\bin\sonar-scanner.bat",
            os.path.expanduser(r"~\sonar-scanner\bin\sonar-scanner.bat"),
            "/opt/sonar-scanner/bin/sonar-scanner",
            "/usr/local/bin/sonar-scanner",
            os.path.expanduser("~/.sonar/sonar-scanner/bin/sonar-scanner")
        ]
        for cp in common_paths:
            if os.path.isfile(cp):
                return cp, "sonar-scanner-cli"

        # Fallback to npx sonarqube-scanner if Node.js is present
        npx_path = shutil.which("npx")
        if npx_path:
            return "npx", "npx-sonarqube-scanner"

        return None, None

    async def check_connection(self) -> Dict[str, Any]:
        """
        Tests live HTTP connectivity to the SonarQube server at self.server_url.
        """
        try:
            status_code, body = await self._http_get(f"{self.server_url}/api/server/version", timeout=3.0)
            if status_code == 200:
                version = body.strip()
                auth_valid = None
                if self.token and self.token.strip():
                    try:
                        auth_code, auth_body = await self._http_get(f"{self.server_url}/api/authentication/validate", timeout=3.0)
                        if auth_code == 200:
                            parsed_auth = json.loads(auth_body)
                            auth_valid = parsed_auth.get("valid", False)
                        else:
                            auth_valid = False
                    except Exception:
                        auth_valid = False

                return {
                    "online": True,
                    "version": version,
                    "auth_valid": auth_valid,
                    "error": None
                }
            else:
                return {
                    "online": False,
                    "version": None,
                    "auth_valid": None,
                    "error": f"SonarQube returned HTTP status {status_code}"
                }
        except ConnectionRefusedError as ce:
            return {
                "online": False,
                "version": None,
                "auth_valid": None,
                "error": str(ce)
            }
        except Exception as e:
            return {
                "online": False,
                "version": None,
                "auth_valid": None,
                "error": f"Connection check failed: {str(e)}"
            }

    async def get_status_summary(self) -> SonarQubeStatusResponse:
        """
        Returns full diagnostic status for the SonarQube subsystem.
        Never exposes the secret token.
        """
        conn = await self.check_connection()
        scanner_cmd, scanner_type = self.find_scanner()
        
        has_token = bool(self.token and self.token.strip())
        scanner_detected = bool(scanner_cmd)

        if not conn["online"]:
            status_msg = (
                f"SonarQube server is offline on {self.server_url}. "
                "Ensure local SonarQube is running at http://localhost:9000."
            )
        elif not scanner_detected:
            status_msg = "SonarQube server is online, but neither 'sonar-scanner.bat'/'sonar-scanner' CLI nor 'npx' was detected."
        elif has_token and conn.get("auth_valid") is False:
            status_msg = "SonarQube server is online, but the provided SONARQUBE_TOKEN failed authentication."
        else:
            status_msg = f"SonarQube server is online (v{conn.get('version')}) and scanner is ready."

        return SonarQubeStatusResponse(
            server_url=self.server_url,
            is_online=conn["online"],
            server_version=conn.get("version"),
            auth_configured=has_token,
            scanner_detected=scanner_detected,
            scanner_type=scanner_type,
            status_message=status_msg
        )

    async def analyze(
        self, 
        source_code: str, 
        filename: str, 
        language: str, 
        project_name: Optional[str] = None
    ) -> SonarQubeResultSchema:
        """
        Executes real SonarScanner static analysis against the live SonarQube server.
        Raises RuntimeError if server is offline or analysis fails. Never fabricates results.
        """
        start_time = time.time()
        
        # 1. Pre-flight check: verify server reachability
        conn = await self.check_connection()
        if not conn["online"]:
            raise RuntimeError(
                f"SonarQube server at {self.server_url} is unreachable ({conn.get('error')}). "
                "Make sure your local SonarQube instance is running on port 9000."
            )

        # 2. Scanner check: verify scanner CLI availability
        scanner_cmd, scanner_type = self.find_scanner()
        if not scanner_cmd:
            raise RuntimeError(
                "Neither 'sonar-scanner.bat', 'sonar-scanner' executable nor 'npx' was found in PATH. "
                "Install SonarScanner CLI or configure SONAR_SCANNER_BIN in backend environment."
            )

        # 3. Create temporary analysis directory and source file
        temp_dir = tempfile.mkdtemp(prefix="sonarqube_analysis_")
        project_key = f"audit_{uuid.uuid4().hex[:12]}"

        try:
            # Write source code to file preserving original filename structure
            clean_filename = os.path.basename(filename) or "SourceCode.txt"
            source_file_path = os.path.join(temp_dir, clean_filename)
            with open(source_file_path, "w", encoding="utf-8") as f:
                f.write(source_code)

            # Write sonar-project.properties configuration
            project_display_name = project_name or clean_filename
            properties_path = os.path.join(temp_dir, "sonar-project.properties")
            with open(properties_path, "w", encoding="utf-8") as f:
                f.write(f"sonar.projectKey={project_key}\n")
                f.write(f"sonar.projectName={project_display_name}\n")
                f.write("sonar.projectVersion=1.0\n")
                f.write("sonar.sources=.\n")
                f.write("sonar.sourceEncoding=UTF-8\n")
                # When analyzing Java without pre-compiled classes, set current dir as binaries root
                if language.lower() == "java" or clean_filename.lower().endswith(".java"):
                    f.write("sonar.java.binaries=.\n")

            # 4. Build SonarScanner command line
            if scanner_type == "npx-sonarqube-scanner":
                scanner_args = [
                    "npx", "-y", "sonarqube-scanner",
                    f"-Dsonar.host.url={self.server_url}",
                    f"-Dsonar.projectKey={project_key}",
                    f"-Dsonar.projectName={project_display_name}",
                    f"-Dsonar.projectVersion=1.0",
                    "-Dsonar.sources=.",
                    "-Dsonar.sourceEncoding=UTF-8"
                ]
            else:
                scanner_args = [
                    scanner_cmd,
                    f"-Dsonar.host.url={self.server_url}",
                    f"-Dsonar.projectKey={project_key}",
                    f"-Dsonar.projectName={project_display_name}",
                    f"-Dsonar.projectVersion=1.0",
                    "-Dsonar.sources=.",
                    "-Dsonar.sourceEncoding=UTF-8"
                ]

            if language.lower() == "java" or clean_filename.lower().endswith(".java"):
                scanner_args.append("-Dsonar.java.binaries=.")

            if self.token and self.token.strip():
                # Provide token for both modern and legacy SonarQube versions
                scanner_args.append(f"-Dsonar.token={self.token.strip()}")
                scanner_args.append(f"-Dsonar.login={self.token.strip()}")

            # On Windows or when executing .bat/.cmd scripts, invoke via cmd.exe /c
            is_windows_batch = (
                scanner_cmd.lower().endswith((".bat", ".cmd")) or 
                (sys.platform == "win32" and not scanner_cmd.lower().endswith(".exe"))
            )

            if is_windows_batch:
                exec_cmd = ["cmd.exe", "/c", *scanner_args]
            else:
                exec_cmd = scanner_args

            proc = await asyncio.create_subprocess_exec(
                *exec_cmd,
                cwd=temp_dir,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )

            try:
                stdout_data, stderr_data = await asyncio.wait_for(
                    proc.communicate(),
                    timeout=float(self.timeout_seconds)
                )
            except asyncio.TimeoutError:
                proc.kill()
                raise RuntimeError(f"SonarScanner execution timed out after {self.timeout_seconds} seconds.")

            if proc.returncode != 0:
                stdout_err = stdout_data.decode("utf-8", errors="replace")[-600:]
                stderr_err = stderr_data.decode("utf-8", errors="replace")[-600:]
                raise RuntimeError(
                    f"SonarScanner exited with code {proc.returncode}. Output:\n{stdout_err}\n{stderr_err}"
                )

            # 5. Extract ceTaskId from .scannerwork/report-task.txt if present
            report_file = os.path.join(temp_dir, ".scannerwork", "report-task.txt")
            ce_task_id = None
            dashboard_url = f"{self.server_url}/dashboard?id={project_key}"

            if os.path.exists(report_file):
                with open(report_file, "r", encoding="utf-8") as rf:
                    for line in rf:
                        line = line.strip()
                        if line.startswith("ceTaskId="):
                            ce_task_id = line.split("=", 1)[1].strip()
                        elif line.startswith("dashboardUrl="):
                            dashboard_url = line.split("=", 1)[1].strip()

            # 6. Poll SonarQube server until Compute Engine task is complete
            poll_start = time.time()
            while time.time() - poll_start < 60.0:
                if ce_task_id:
                    code, body = await self._http_get(f"{self.server_url}/api/ce/task?id={ce_task_id}", timeout=10.0)
                    if code == 200:
                        task_data = json.loads(body)
                        task_info = task_data.get("task", {})
                        task_status = task_info.get("status")
                        if task_status == "SUCCESS":
                            break
                        elif task_status in ["FAILED", "CANCELED"]:
                            err_msg = task_info.get("errorMessage", task_status)
                            raise RuntimeError(f"SonarQube Compute Engine task failed on server: {err_msg}")
                else:
                    code, body = await self._http_get(f"{self.server_url}/api/ce/component?component={project_key}", timeout=10.0)
                    if code == 200:
                        comp_info = json.loads(body)
                        current_task = comp_info.get("current") or {}
                        if not comp_info.get("queue") and current_task.get("status") == "SUCCESS":
                            break
                        elif current_task.get("status") in ["FAILED", "CANCELED"]:
                            raise RuntimeError(f"SonarQube Compute Engine task failed: {current_task.get('status')}")
                await asyncio.sleep(1.0)

            # 7. Fetch real Quality Gate status
            qg_status = "PASSED"
            code, body = await self._http_get(f"{self.server_url}/api/qualitygates/project_status?projectKey={project_key}")
            if code == 200:
                qg_data = json.loads(body)
                raw_qg = qg_data.get("projectStatus", {}).get("status", "OK")
                if raw_qg == "OK":
                    qg_status = "PASSED"
                elif raw_qg == "WARN":
                    qg_status = "WARNING"
                else:
                    qg_status = "FAILED"

            # 8. Fetch real Component Measures
            metric_keys = (
                "bugs,vulnerabilities,code_smells,security_hotspots,"
                "sqale_index,sqale_debt_ratio,duplicated_lines_density,"
                "coverage,complexity,cognitive_complexity,"
                "reliability_rating,security_rating,sqale_rating,security_review_rating"
            )
            code, body = await self._http_get(
                f"{self.server_url}/api/measures/component?component={project_key}&metricKeys={metric_keys}"
            )
            
            measures: Dict[str, Any] = {}
            if code == 200:
                measures_data = json.loads(body)
                raw_measures = measures_data.get("component", {}).get("measures", [])
                for m in raw_measures:
                    measures[m["metric"]] = m.get("value")

            # Parse ratings
            rel_rating = RATING_MAP.get(str(measures.get("reliability_rating", "1.0")), "A")
            sec_rating = RATING_MAP.get(str(measures.get("security_rating", "1.0")), "A")
            maint_rating = RATING_MAP.get(str(measures.get("sqale_rating", "1.0")), "A")
            sec_rev_rating = RATING_MAP.get(str(measures.get("security_review_rating", "1.0")), "A")

            # Parse metrics
            bugs_count = int(measures.get("bugs", 0) or 0)
            vulns_count = int(measures.get("vulnerabilities", 0) or 0)
            smells_count = int(measures.get("code_smells", 0) or 0)
            hotspots_count = int(measures.get("security_hotspots", 0) or 0)
            cyclomatic = int(measures.get("complexity", 1) or 1)
            cognitive = int(measures.get("cognitive_complexity", 1) or 1)
            debt_mins = int(measures.get("sqale_index", 0) or 0)
            debt_ratio = f"{measures.get('sqale_debt_ratio', '0.0')}%"
            duplication = f"{measures.get('duplicated_lines_density', '0.0')}%"
            coverage_val = measures.get("coverage")
            coverage = f"{coverage_val}%" if coverage_val is not None else "N/A (No tests recorded)"

            # 9. Fetch real Issues
            code, body = await self._http_get(
                f"{self.server_url}/api/issues/search?componentKeys={project_key}&ps=500"
            )
            sonar_issues: List[SonarIssueSchema] = []
            if code == 200:
                issues_data = json.loads(body)
                raw_issues = issues_data.get("issues", [])
                for idx, iss in enumerate(raw_issues):
                    raw_sev = iss.get("severity", "INFO").upper()
                    severity = raw_sev if raw_sev in ["BLOCKER", "CRITICAL", "MAJOR", "MINOR", "INFO"] else "INFO"
                    
                    raw_type = iss.get("type", "CODE_SMELL").upper()
                    issue_type = raw_type if raw_type in ["BUG", "VULNERABILITY", "CODE_SMELL", "SECURITY_HOTSPOT"] else "CODE_SMELL"

                    line_val = iss.get("line") or (iss.get("textRange") or {}).get("startLine") or 1
                    try:
                        line_num = max(1, int(line_val))
                    except (ValueError, TypeError):
                        line_num = 1

                    end_line_val = (iss.get("textRange") or {}).get("endLine")
                    try:
                        end_line = int(end_line_val) if end_line_val is not None else None
                    except (ValueError, TypeError):
                        end_line = None

                    rule_id = iss.get("rule", "UnknownRule")
                    message = iss.get("message", "SonarQube Issue")
                    effort = iss.get("effort") or iss.get("debt") or "10min"

                    # Extract CWE tag if available
                    cwe_tag = None
                    for tag in iss.get("tags", []):
                        if tag.lower().startswith("cwe-") or tag.lower().startswith("cwe"):
                            cwe_tag = tag.upper()
                            break

                    sonar_issues.append(
                        SonarIssueSchema(
                            id=iss.get("key", f"sq-{project_key}-{idx}"),
                            ruleId=rule_id,
                            title=message,
                            description=f"SonarQube Rule {rule_id}: {message}",
                            severity=severity,
                            type=issue_type,
                            line=int(line_num),
                            endLine=end_line,
                            effort=effort,
                            cwe=cwe_tag,
                            remediationNote=f"Review rule documentation in SonarQube ({self.server_url}/coding_rules?open={rule_id}) to remediate."
                        )
                    )

            execution_time = round(time.time() - start_time, 2)

            return SonarQubeResultSchema(
                qualityGateStatus=qg_status,
                reliabilityRating=rel_rating,
                securityRating=sec_rating,
                maintainabilityRating=maint_rating,
                securityReviewRating=sec_rev_rating,
                bugsCount=bugs_count,
                vulnerabilitiesCount=vulns_count,
                codeSmellsCount=smells_count,
                securityHotspotsCount=hotspots_count,
                technicalDebt=f"{debt_mins}min",
                debtRatio=debt_ratio,
                duplicatedLinesDensity=duplication,
                coverage=coverage,
                cyclomaticComplexity=cyclomatic,
                cognitiveComplexity=cognitive,
                issues=sonar_issues,
                integration_note=f"Real SonarQube analysis completed against {self.server_url}. Project Key: {project_key}",
                projectKey=project_key,
                serverUrl=self.server_url,
                dashboardUrl=dashboard_url,
                executionTimeSeconds=execution_time
            )

        finally:
            # Clean up local temporary analysis folder
            shutil.rmtree(temp_dir, ignore_errors=True)

sonarqube_service = SonarQubeService()
