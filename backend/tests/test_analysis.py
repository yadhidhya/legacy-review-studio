import unittest
from unittest.mock import AsyncMock, patch

from routers.analysis import analyze_code
from schemas.analysis_schema import AnalyzeRequest


class AnalysisErrorReportingTests(unittest.IsolatedAsyncioTestCase):
    async def test_empty_sonarqube_exception_is_reported(self):
        request = AnalyzeRequest(
            source_code="class Example {}",
            filename="Example.java",
            language="java"
        )

        with (
            patch("routers.analysis.settings.SONARQUBE_ENABLED", True),
            patch(
                "routers.analysis.sonarqube_service.analyze",
                new_callable=AsyncMock,
                side_effect=NotImplementedError()
            ),
        ):
            response = await analyze_code(request)

        self.assertIsNone(response.sonarqube)
        self.assertIn("NotImplementedError", response.sonarqube_error)
        self.assertIn("No additional error details", response.sonarqube_error)
        self.assertEqual(response.services_status["sonarqube"], "error")


if __name__ == "__main__":
    unittest.main()
