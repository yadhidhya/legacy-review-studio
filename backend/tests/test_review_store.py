import base64
import hashlib
import sqlite3
import tempfile
import unittest
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from main import app
from config import settings
from routers.auth import COOKIE, GOOGLE_CALLBACK, PKCE_COOKIE
from services.review_store import ReviewStore
from schemas.analysis_schema import DefectPredictionResultSchema, LlmReviewResultSchema, StaticAnalysisResult, StaticFinding


class SnapshotTests(unittest.TestCase):
    def setUp(self):
        self.folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.path = self.folder / "history.sqlite3"
        self.enterContext(patch.dict("os.environ", REVIEW_DB_PATH=str(self.path)))
        self.enterContext(patch.object(settings, "SONARQUBE_ENABLED", False))
        self.enterContext(patch.object(settings, "LLM_ENABLED", True))
        self.enterContext(patch("routers.analysis.llm_service.review_code", return_value=LlmReviewResultSchema(
            executiveSummary="Reviewed", findings=[], reviewerModel="test", latencySeconds=0)))
        self.client = self.enterContext(TestClient(app))
        self.alice_id = "84ddf21e-2a76-43bb-aa54-a605bb3c7774"
        self.bob_id = "37e3bba1-93f7-4f37-8abc-5518ca436cc9"
        async def provider(method, path, token=None, **kwargs):
            if path == "signup":
                return httpx.Response(200, json={})
            details = kwargs.get("json", {})
            if path == "token?grant_type=password" and details["password"] == "test-password":
                token = details["email"].split("@")[0]
                user_id = {"alice": self.alice_id, "bob": self.bob_id}[token]
                return httpx.Response(200, json={"user": {"id": user_id, "email": kwargs["json"]["email"],
                    "email_confirmed_at": "2026-01-01"}, "access_token": token, "expires_in": 3600})
            if path == "token?grant_type=pkce" and details["auth_code"] == "test-google-code":
                if details["code_verifier"] != self.google_verifier:
                    return httpx.Response(401)
                return httpx.Response(200, json={"user": {"id": self.alice_id, "email": "alice@example.com",
                    "email_confirmed_at": "2026-01-01"}, "access_token": "alice", "expires_in": 3600})
            if path == "user" and token in ("alice", "bob"):
                user_id = self.alice_id if token == "alice" else self.bob_id
                return httpx.Response(200, json={"id": user_id, "email": token + "@example.com",
                    "email_confirmed_at": "2026-01-01"})
            return httpx.Response(401)
        self.enterContext(patch("routers.auth.provider", side_effect=provider))
        self.enterContext(patch.dict("os.environ", SESSION_SECURE="false", PUBLIC_ORIGIN="http://testserver"))
        self.payload = dict(filename="example.py", language="python", project_name="archive",
                            source_code="# SOURCE_MARKER_PRIVATE\nprint(3)")

    def login(self, who, client=None):
        client = client or self.client
        response = client.post("/api/auth/login", headers={"Origin": "http://testserver"},
                               json={"email": f"{who}@example.com", "password": "test-password"})
        self.assertEqual(response.status_code, 200)
        self.assertIn("HttpOnly", response.headers["Set-Cookie"])
        self.assertNotIn("access_token", response.json())

    def test_snapshot_survives_reopen_without_source_or_reanalysis(self):
        self.login("alice")
        result = self.client.post("/api/analyze", json=self.payload).json()
        self.assertTrue(result["saved"])
        self.assertIsNone(result["local_timestamp"])
        self.assertIsNone(result["time_zone"])
        store = ReviewStore(self.path)
        review_id = result["analysis_id"]
        snapshot = store.get(review_id, self.alice_id)
        self.assertEqual(snapshot.model_dump(mode="json"), result)
        self.assertEqual(snapshot.llmReview.findings, [])
        self.assertEqual(snapshot.explainability.status, "unavailable")
        self.assertNotIn(b"SOURCE_MARKER_PRIVATE", self.path.read_bytes())
        with self.assertRaises(sqlite3.IntegrityError):
            store.save(snapshot, self.alice_id)
        self.assertEqual(len(store.summaries(50, 0, self.alice_id)), 1)
        self.assertEqual(self.client.get("/api/analyze/history/" + review_id).json(), result)
        self.assertEqual(self.client.get("/api/analyze/history/missing").status_code, 404)

    def test_local_audit_timestamp_is_saved_without_changing_the_utc_instant(self):
        self.login("alice")
        completion = datetime(2026, 12, 21, 19, 51, 47, tzinfo=timezone.utc)
        with patch("routers.analysis.datetime", wraps=datetime) as clock:
            clock.now.return_value = completion
            response = self.client.post("/api/analyze", json={**self.payload, "time_zone": "Asia/Kolkata"})
        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["timestamp"], "2026-12-21 19:51:47 UTC")
        self.assertEqual(result["local_timestamp"], "2026-12-22T01:21:47+05:30")
        self.assertEqual(result["time_zone"], "Asia/Kolkata")
        self.assertEqual(datetime.fromisoformat(result["local_timestamp"]), completion)
        summary = self.client.get("/api/analyze/history").json()[0]
        self.assertEqual(summary["date"], result["timestamp"])
        self.assertEqual(summary["localTimestamp"], result["local_timestamp"])
        self.assertEqual(summary["timeZone"], result["time_zone"])
        self.assertEqual(self.client.get("/api/analyze/history/" + result["analysis_id"]).json(), result)

    def test_invalid_time_zone_still_returns_a_utc_review(self):
        self.login("alice")
        response = self.client.post("/api/analyze", json={**self.payload, "time_zone": "Invalid/Zone"})
        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertTrue(result["timestamp"].endswith(" UTC"))
        self.assertIsNone(result["local_timestamp"])
        self.assertIsNone(result["time_zone"])

    def test_failed_write_returns_completed_review(self):
        self.login("alice")
        with patch.object(ReviewStore, "save", side_effect=sqlite3.OperationalError()):
            result = self.client.post("/api/analyze", json=self.payload).json()
        self.assertFalse(result["saved"])
        self.assertEqual(result["llmReview"]["executiveSummary"], "Reviewed")

    def test_static_findings_are_saved_and_reopened_without_another_scan(self):
        self.login("alice")
        scan = StaticAnalysisResult(
            engine="Ruff", status="completed",
            findings=[StaticFinding(rule="F821", severity="warning", line=2, message="Undefined name")],
        )
        with patch("routers.analysis.scan_source", return_value=scan) as run:
            response = self.client.post("/api/analyze", json=self.payload).json()
            saved = self.client.get("/api/analyze/history/" + response["analysis_id"]).json()
        run.assert_awaited_once()
        self.assertEqual(response["static_analysis"], scan.model_dump())
        self.assertEqual(saved["static_analysis"], response["static_analysis"])
        self.assertIsNone(saved["sonarqube"])

    def test_restricted_gemini_requires_an_approved_reviewer_and_opt_in(self):
        with patch.object(settings, "GEMINI_REVIEWERS", frozenset({"alice@example.com"})), patch(
            "routers.analysis.llm_service.review_code",
            return_value=LlmReviewResultSchema(executiveSummary="Reviewed", findings=[], reviewerModel="test", latencySeconds=0),
        ) as review:
            self.login("alice")
            self.assertEqual(self.client.get("/api/auth/session").json()["gemini_access"], "configured")
            skipped = self.client.post("/api/analyze", json=self.payload).json()
            self.assertEqual(skipped["services_status"]["llm_review"], "skipped")
            self.assertIsNotNone(skipped["static_analysis"])
            with TestClient(app) as bob:
                self.login("bob", bob)
                self.assertEqual(bob.get("/api/auth/session").json()["gemini_access"], "restricted")
                restricted = bob.post("/api/analyze", json={**self.payload, "include_gemini": True}).json()
                self.assertEqual(restricted["services_status"]["llm_review"], "restricted")
                self.assertIsNone(restricted["llmReview"])
            review.assert_not_awaited()
            completed = self.client.post("/api/analyze", json={**self.payload, "include_gemini": True}).json()
            self.assertEqual(completed["services_status"]["llm_review"], "completed")
            review.assert_awaited_once()

    def test_guests_and_invalid_sessions_cannot_use_live_endpoints(self):
        for route in ("/api/analyze/history", "/api/analyze/history/unknown"):
            self.assertEqual(self.client.get(route).status_code, 401)
        self.client.cookies.set(COOKIE, "invalid")
        self.assertEqual(self.client.post("/api/analyze", json=self.payload).status_code, 401)
        self.assertEqual(self.client.get("/api/health").status_code, 200)

    def test_accounts_list_and_reopen_only_their_own_reviews(self):
        self.login("alice")
        alice = self.client.post("/api/analyze", json=self.payload).json()["analysis_id"]
        with TestClient(app) as bob:
            self.login("bob", bob)
            self.assertEqual(bob.get("/api/analyze/history").json(), [])
            other = bob.post("/api/analyze", json={**self.payload, "owner_id": self.alice_id}).json()["analysis_id"]
            self.assertEqual(bob.get("/api/analyze/history/" + alice).status_code, 404)
            self.assertEqual(bob.get("/api/analyze/history/" + other).status_code, 200)
            self.assertEqual([r["id"] for r in bob.get("/api/analyze/history").json()], [other])
        self.assertEqual(self.client.get("/api/analyze/history/" + other).status_code, 404)
        self.assertEqual([r["id"] for r in self.client.get("/api/analyze/history").json()], [alice])

    def test_legacy_snapshots_remain_unassigned(self):
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute("CREATE TABLE reviews (id TEXT PRIMARY KEY, stamp TEXT, summary TEXT, snapshot TEXT)")
            db.execute("INSERT INTO reviews VALUES ('legacy', '', '{}', '{}')")
        self.login("alice")
        self.assertEqual(self.client.get("/api/analyze/history").json(), [])
        self.assertEqual(self.client.get("/api/analyze/history/legacy").status_code, 404)
        with closing(sqlite3.connect(self.path)) as db:
            self.assertEqual(db.execute("SELECT owner_id FROM reviews").fetchone(), (None,))

    def test_latest_scored_review_skips_unscored_results_and_respects_ownership(self):
        self.login("alice")
        payload = {**self.payload, "filename": "Sample.java", "language": "java", "source_code": "class Sample {}"}
        prediction = DefectPredictionResultSchema(defectProbability=0.0, status="completed", language="java")
        with patch("routers.analysis.run_prediction", return_value=prediction), patch(
            "routers.analysis.scan_source", return_value=StaticAnalysisResult(engine="PMD", status="completed")
        ):
            scored = self.client.post("/api/analyze", json=payload).json()
        unscored = self.client.post("/api/analyze", json=self.payload).json()
        recent = self.client.get("/api/analyze/history?limit=1").json()
        self.assertEqual(recent[0]["id"], unscored["analysis_id"])
        self.assertIsNone(recent[0]["defectProbability"])
        url = "/api/analyze/history?limit=1&scored_only=true"
        latest_score = self.client.get(url).json()
        self.assertEqual(latest_score[0]["id"], scored["analysis_id"])
        self.assertEqual(latest_score[0]["defectProbability"], 0.0)
        with TestClient(app) as bob:
            self.login("bob", bob)
            self.assertEqual(bob.get(url).json(), [])

    def test_signup_login_and_logout(self):
        data = {"email": "alice@example.com", "password": "test-password"}
        self.assertEqual(self.client.post("/api/auth/signup", json=data).status_code, 403)
        headers = {"Origin": "http://testserver"}
        self.assertEqual(self.client.post("/api/auth/signup", headers=headers, json=data).status_code, 200)
        self.assertEqual(self.client.get("/api/auth/session").status_code, 401)
        self.login("alice")
        self.assertEqual(self.client.get("/api/auth/session").json()["id"], self.alice_id)
        self.assertEqual(self.client.post("/api/auth/logout", headers=headers).status_code, 204)
        self.assertEqual(self.client.get("/api/auth/session").status_code, 401)

    def test_quota_blocks_calls_before_a_review_runs(self):
        self.login("alice")
        with patch.object(settings, "REVIEWS_PER_ACCOUNT_HOUR", 1):
            self.assertEqual(self.client.post("/api/analyze", json=self.payload).status_code, 200)
            with closing(sqlite3.connect(self.path)) as db:
                created_at, = db.execute("SELECT created_at FROM review_usage").fetchone()
            with patch("routers.analysis.scan_source") as scan:
                blocked = self.client.post("/api/analyze", json=self.payload)
                scan.assert_not_awaited()
            self.assertEqual(blocked.status_code, 429)
            self.assertIn("this account", blocked.json()["detail"])
            self.assertEqual(blocked.json()["code"], "hourly_review_limit")
            self.assertEqual(blocked.json()["scope"], "account")
            self.assertEqual(datetime.fromisoformat(blocked.json()["retry_at"]).timestamp(), created_at + 3600)
            self.assertGreater(int(blocked.headers["Retry-After"]), 0)
        with TestClient(app) as bob, patch.object(settings, "REVIEWS_TOTAL_HOUR", 1):
            self.login("bob", bob)
            blocked = bob.post("/api/analyze", json=self.payload)
            self.assertEqual(blocked.status_code, 429)
            self.assertIn("this workspace", blocked.json()["detail"])
            self.assertEqual(blocked.json()["scope"], "workspace")
            self.assertEqual(datetime.fromisoformat(blocked.json()["retry_at"]).timestamp(), created_at + 3600)

    def test_google_exchanges_code_and_opens_existing_account(self):
        self.login("alice")
        review_id = self.client.post("/api/analyze", json=self.payload).json()["analysis_id"]
        with TestClient(app) as browser, patch.dict("os.environ", SUPABASE_URL="https://example.supabase.co",
                SUPABASE_PUBLISHABLE_KEY="dummy", GOOGLE_SIGN_IN_ENABLED="true"):
            start = browser.post("/api/auth/google", headers={"Origin": "http://testserver"})
            self.assertEqual(start.status_code, 200)
            url = urlparse(start.json()["url"])
            params = parse_qs(url.query)
            self.assertEqual(url.netloc, "example.supabase.co")
            self.assertEqual(params["redirect_to"], ["http://testserver" + GOOGLE_CALLBACK])
            self.assertEqual(params["provider"], ["google"])
            self.assertEqual(params["code_challenge_method"], ["s256"])
            self.google_verifier = browser.cookies.get(PKCE_COOKIE)
            challenge = base64.urlsafe_b64encode(hashlib.sha256(self.google_verifier.encode()).digest()).decode().rstrip("=")
            self.assertEqual(params["code_challenge"], [challenge])
            self.assertNotIn(self.google_verifier, start.text)
            result = browser.get(GOOGLE_CALLBACK, params={"code": "test-google-code"}, follow_redirects=False)
            self.assertEqual(result.status_code, 303)
            self.assertEqual(result.headers["location"], "/")
            self.assertEqual(result.headers["referrer-policy"], "no-referrer")
            self.assertIsNone(browser.cookies.get(PKCE_COOKIE))
            self.assertEqual(browser.get("/api/analyze/history/" + review_id).status_code, 200)

    def test_google_callback_requires_browser_that_started_sign_in(self):
        response = self.client.get(GOOGLE_CALLBACK, params={"code": "test-google-code"}, follow_redirects=False)
        self.assertEqual(response.status_code, 303)
        self.assertEqual(response.headers["location"], "/?signin=google")
        self.assertEqual(self.client.get("/api/auth/session").status_code, 401)
