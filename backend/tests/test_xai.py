import math
import unittest
from unittest.mock import AsyncMock, patch

from config import settings
from routers.analysis import analyze_code
from schemas.analysis_schema import AnalyzeRequest
from services.prediction_service import FEATURE_NAMES, prediction_service
from services.xai_service import XAIService, xai_service


class ExplanationTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.request = AnalyzeRequest(filename="Counter.java", language="java",
            source_code="class Counter { int twice(int n) { return n + 2; } }")
        for key in ("XAI_ENABLED", "ML_MODEL_ENABLED", "SONARQUBE_ENABLED", "LLM_ENABLED"):
            self.enterContext(patch.object(settings, key, True))
        self.secret = "private-test-token"
        for target in ("sonarqube_service.analyze", "llm_service.review_code"):
            self.enterContext(patch("routers.analysis." + target, AsyncMock(side_effect=RuntimeError(self.secret))))

    async def test_health_distinguishes_lazy_java_explainer_from_missing_dependencies(self):
        await prediction_service.warm_up()
        service = XAIService()
        with patch("services.xai_service.find_spec", return_value=True):
            self.assertEqual(service.status, "on Java reviews")
        with patch("services.xai_service.find_spec", return_value=None):
            self.assertEqual(service.status, "unavailable")

    async def test_java_contributions_survive_provider_failures(self):
        with self.assertLogs("routers.analysis") as logs:
            result = await analyze_code(self.request)
        self.assertNotIn(self.secret, result.model_dump_json() + str(logs.output))
        shap = result.explainability
        self.assertEqual(shap.status, "completed")
        self.assertEqual(result.services_status["sonarqube"], "error")
        self.assertEqual(result.services_status["llm_review"], "failed")
        self.assertIsNone(result.defectPrediction.sonarCyclomaticComplexity)
        self.assertIsNone(result.xai)
        prediction = result.defectPrediction
        self.assertEqual(shap, await xai_service.explain(prediction))
        self.assertEqual({r.feature: r.value for r in shap.contributions}, prediction.features)
        self.assertEqual(shap.topPositiveContributors, [r.feature for r in shap.contributions if r.shapValue > 0][:3])
        self.assertEqual(shap.topNegativeContributors, [r.feature for r in shap.contributions if r.shapValue < 0][:3])
        self.assertTrue(shap.topPositiveContributors and shap.topNegativeContributors)
        self.assertEqual(shap.contributions, sorted(shap.contributions, key=lambda r: -abs(r.shapValue)))
        self.assertAlmostEqual(shap.baseValue + sum(r.shapValue for r in shap.contributions), shap.predictedValue)
        self.assertAlmostEqual(1 / (1 + math.exp(-shap.predictedValue)), prediction.defectProbability)
        explainer = xai_service._load()
        for row in shap.contributions:
            idx = FEATURE_NAMES.index(row.feature)
            expected = prediction_service.load_model().weights[row.feature] * (row.value - explainer.mean[idx])
            self.assertAlmostEqual(row.shapValue, expected)

    async def test_explainer_failures_preserve_prediction(self):
        for exc, state in ((ImportError(), "unavailable"), (FileNotFoundError(), "unavailable"),
                           (RuntimeError(self.secret), "failed")):
            with self.subTest(state=state), patch.object(xai_service, "_load", side_effect=exc), self.assertLogs() as logs:
                result = await analyze_code(self.request)
                self.assertIsNotNone(result.defectPrediction)
                self.assertEqual(result.explainability.status, state)
                self.assertIsNone(result.explainability.predictedValue)
                self.assertFalse(result.explainability.contributions)
                self.assertNotIn(self.secret, result.model_dump_json() + str(logs.output))

    async def test_missing_prediction_disabled_and_nonfinite(self):
        service = XAIService()
        self.assertEqual((await service.explain(None)).status, "unavailable")
        with patch.object(settings, "XAI_ENABLED", False):
            self.assertEqual((await service.explain(None)).status, "not_configured")
        prediction = await prediction_service.predict_defects(self.request.source_code)
        with patch.object(service, "_load") as loader:
            loader.return_value.expected_value = float("nan")
            loader.return_value.shap_values.return_value = [[0.] * len(FEATURE_NAMES)]
            self.assertEqual((await service.explain(prediction)).status, "failed")
