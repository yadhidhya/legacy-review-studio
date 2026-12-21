import json
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from routers.analysis import analyze_code
from schemas.analysis_schema import AnalyzeRequest, SonarQubeResultSchema


class AnalysisErrorReportingTests(unittest.IsolatedAsyncioTestCase):
    async def test_empty_sonarqube_exception_is_reported(self):
        request = AnalyzeRequest(
            source_code="class Example {}",
            filename="Example.java",
            language="java"
        )

        with (
            patch("routers.analysis.settings.SONARQUBE_ENABLED", True),
            patch("routers.analysis.settings.LLM_ENABLED", False),
            patch(
                "routers.analysis.sonarqube_service.analyze",
                new_callable=AsyncMock,
                side_effect=NotImplementedError()
            ),
        ):
            response = await analyze_code(request)

        self.assertIsNone(response.sonarqube)
        self.assertIn("could not complete", response.sonarqube_error)
        self.assertEqual(response.services_status["sonarqube"], "error")
        self.assertEqual(response.services_status["llm_review"], "unconfigured")
        self.assertIsNone(response.llmReview)


class GeminiAnalysisTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.request = AnalyzeRequest(
            source_code="class Example {\n  static int doubleIt(int n) { return n + 2; }\n}",
            filename="Example.java",
            language="java"
        )
        self.api_key = "dummy-review-key-for-tests"
        for setting, value in {
            "LLM_ENABLED": True,
            "GEMINI_API_KEY": self.api_key,
            "GEMINI_MODEL": "gemini-test",
            "SONARQUBE_ENABLED": True
        }.items():
            self.enterContext(patch("routers.analysis.settings." + setting, value))
        self.post = self.enterContext(patch("httpx.AsyncClient.post", new_callable=AsyncMock))
        self.scan = self.enterContext(patch("routers.analysis.sonarqube_service.analyze", new_callable=AsyncMock))
        self.scan.return_value = SonarQubeResultSchema(
            qualityGateStatus="PASSED", reliabilityRating="A", securityRating="A",
            maintainabilityRating="A", securityReviewRating="A", bugsCount=0,
            vulnerabilitiesCount=0, codeSmellsCount=0, securityHotspotsCount=0,
            technicalDebt="0min", debtRatio="0%", duplicatedLinesDensity="0%",
            coverage="0%", cyclomaticComplexity=1, cognitiveComplexity=0, issues=[]
        )
        self.finding = {
            "title": "doubleIt adds two",
            "severity": "MEDIUM",
            "lines": [2],
            "rootCause": "Returning n + 2 adds a constant instead of doubling n.",
            "recommendation": "Return n * 2."
        }

    def mock_review(self, findings):
        review = {"executiveSummary": "Reviewed the method.", "findings": findings}
        self.post.return_value = httpx.Response(200, json={
            "modelVersion": "gemini-test-version",
            "candidates": [{
                "finishReason": "STOP",
                "content": {"parts": [{"text": json.dumps(review)}]}
            }]
        }, request=httpx.Request("POST", "https://example.invalid"))

    async def test_real_service_maps_structured_review_even_when_sonar_fails(self):
        self.scan.side_effect = RuntimeError("scanner offline")
        self.mock_review([self.finding])

        result = await analyze_code(self.request)

        self.assertEqual(result.services_status["sonarqube"], "error")
        self.assertEqual(result.services_status["llm_review"], "completed")
        review = result.llmReview
        self.assertEqual(review.reviewerModel, "gemini-test-version")
        self.assertGreaterEqual(review.latencySeconds, 0)
        self.assertEqual(review.executiveSummary, "Reviewed the method.")
        self.assertEqual(review.findings[0].lines, [2])
        self.assertEqual(review.findings[0].recommendation, self.finding["recommendation"])
        self.assertNotIn("hallucinationGroundingScore", review.model_dump())
        self.assertNotIn(self.api_key, result.model_dump_json())
        payload = self.post.call_args.kwargs["json"]
        source_input = payload["contents"][0]["parts"][0]["text"]
        self.assertIn("Example.java", source_input)
        self.assertIn("return n + 2", source_input)
        self.assertIn("java", source_input)
        self.assertNotIn(self.api_key, json.dumps(payload))

    async def test_empty_review_is_a_completed_review(self):
        self.mock_review([])
        result = await analyze_code(self.request)
        self.assertEqual(result.services_status["llm_review"], "completed")
        self.assertEqual(result.llmReview.findings, [])
        self.assertIsNone(result.llm_error)

    async def test_rate_limit_preserves_sonar_results_and_hides_provider_body(self):
        self.post.return_value = httpx.Response(
            429, text=f"private provider body {self.api_key}",
            request=httpx.Request("POST", "https://example.invalid")
        )
        result = await analyze_code(self.request)
        self.assertEqual(result.services_status["llm_review"], "rate_limited")
        self.assertIsNone(result.llmReview)
        self.assertTrue(result.llm_error)
        self.assertEqual(result.sonarqube, self.scan.return_value)
        self.post.assert_awaited_once()
        self.assertNotIn("private provider body", result.model_dump_json())
        self.assertNotIn(self.api_key, result.model_dump_json())

    async def test_gemini_retries_overload_then_returns_its_review(self):
        self.mock_review([self.finding])
        self.post.side_effect = [httpx.Response(503), self.post.return_value]
        with patch("services.llm_service.sleep", new_callable=AsyncMock) as pause:
            result = await analyze_code(self.request)

        self.assertEqual(result.services_status["llm_review"], "completed")
        self.assertEqual(result.llmReview.findings[0].lines, [2])
        self.assertEqual(self.post.await_count, 2)
        pause.assert_awaited_once()

    async def test_gemini_stops_retrying_overload_and_preserves_other_results(self):
        self.post.return_value = httpx.Response(503, text=f"private body {self.api_key}")
        with patch("services.llm_service.sleep", new_callable=AsyncMock) as pause:
            result = await analyze_code(self.request)

        self.assertEqual(result.services_status["llm_review"], "failed")
        self.assertIn("temporarily overloaded", result.llm_error)
        self.assertIsNone(result.llmReview)
        self.assertEqual(result.sonarqube, self.scan.return_value)
        self.assertNotIn(self.api_key, result.model_dump_json())
        self.assertEqual(self.post.await_count, 3)
        self.assertEqual(pause.await_count, 2)

    async def test_output_token_limit_has_its_own_status(self):
        self.post.return_value = httpx.Response(
            200, json={"candidates": [{"finishReason": "MAX_TOKENS"}]},
            request=httpx.Request("POST", "https://example.invalid"),
        )
        result = await analyze_code(self.request)
        self.assertEqual(result.services_status["llm_review"], "output_limited")
        self.assertIsNone(result.llmReview)
        self.assertIsNotNone(result.static_analysis)

    async def test_invalid_line_range_is_reported_as_failed_review(self):
        self.mock_review([{**self.finding, "lines": [2, 500]}])
        result = await analyze_code(self.request)
        self.assertEqual(result.services_status["llm_review"], "failed")
        self.assertIsNone(result.llmReview)
        self.assertEqual(result.sonarqube, self.scan.return_value)

    async def test_timeout_preserves_sonar_results(self):
        self.post.side_effect = httpx.ReadTimeout(self.api_key)
        result = await analyze_code(self.request)
        self.assertEqual(result.services_status["llm_review"], "failed")
        self.assertIsNone(result.llmReview)
        self.assertEqual(result.sonarqube, self.scan.return_value)
        self.assertNotIn(self.api_key, result.model_dump_json())


if __name__ == "__main__":
    unittest.main()
