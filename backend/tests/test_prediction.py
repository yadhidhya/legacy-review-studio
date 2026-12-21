import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from routers.analysis import analyze_code
from schemas.analysis_schema import AnalyzeRequest, LlmReviewResultSchema
from services.prediction_service import JAVA_RELEASE_MODEL_PATH, PredictionError, PredictionService, extract_java_features
from services.source_features import extract_source_features
from train_defect_model import train_model


class PredictionTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.enterContext(patch("config.settings.ML_MODEL_ENABLED", True))
        self.enterContext(patch("config.settings.ML_DECISION_THRESHOLD", "0.5"))
        self.enterContext(patch("routers.analysis.ReviewStore"))
        self.request = AnalyzeRequest(
            source_code="class Example { boolean even(int n) { return n % 2 == 0; } }",
            filename="Example.java",
            language="java",
        )

    def test_counts_java_features_without_counting_comment_or_string_tokens(self):
        source = (
            "class Example {\n"
            "  // while (9) { }\n\n"
            "  int run(int n) {\n"
            '    String tag = "if 99";\n'
            "    try { for (int i = 0; i < n; i++) { if (i == 2) return i; } }\n"
            "    catch (Exception e) { return -1; }\n"
            "    return n;\n"
            "  }\n}"
        )
        self.assertEqual(extract_java_features(source), {
            "linesOfCode": 8, "blankLines": 1, "commentLines": 1,
            "branches": 1, "loops": 1, "methods": 1, "maxBraceDepth": 4,
            "exceptionHandlers": 1, "numericLiterals": 3,
        })

    def test_python_features_have_defined_counts_and_handle_incomplete_code(self):
        source = 'import re\n\n# while 5\ndef run(n):\n    if n > 2:\n        return "for 7"\n'
        features = extract_source_features(source, "python")
        self.assertEqual(features, extract_source_features(source, "python"))
        self.assertEqual(features, {
            "linesOfCode": 4, "blankLines": 1, "commentLines": 1, "branches": 1,
            "loops": 0, "methods": 1, "nestingDepth": 2, "exceptionHandlers": 0,
            "numericLiterals": 1, "imports": 1, "typeDeclarations": 0,
            "averageLineLength": 10.67, "maximumLineLength": 22,
        })
        self.assertNotIn("methods", extract_source_features("def f(:", "python"))

    async def test_train_load_and_classify_below_threshold(self):
        folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        path = folder / "model.json"
        first = train_model(path)
        self.assertEqual(first, train_model(path))
        service = PredictionService(path)
        await service.warm_up()
        result = await service.predict_defects(self.request.source_code)
        self.assertGreater(result.defectProbability, 0)
        self.assertLess(result.defectProbability, result.decisionThreshold)
        self.assertEqual(result.classification, "CLEAN")
        self.assertEqual(result.trainingRows, first.trainingRows)
        self.assertEqual(result.datasetStatus, "development_baseline")
        self.assertIsNone(result.metrics)
        self.assertEqual(result.status, "development_baseline")
        self.assertEqual(result.artifactId, first.artifact_id)

    async def test_rejects_mismatched_feature_schema(self):
        folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        path = folder / "model.json"
        artifact = train_model(path)
        artifact.weights.pop("methods")
        path.write_text(artifact.model_dump_json(), encoding="utf-8")
        with self.assertRaisesRegex(PredictionError, "could not be loaded"):
            await PredictionService(path).predict_defects(self.request.source_code)

    async def test_release_artifact_uses_validated_cutoff_and_matches_evaluation_report(self):
        service = PredictionService(JAVA_RELEASE_MODEL_PATH)
        artifact = service.load_model()
        report = json.loads(JAVA_RELEASE_MODEL_PATH.with_name("defect_model_v2_evaluation.json").read_text())
        self.assertEqual(artifact.artifact_id, report["artifactId"])
        self.assertFalse(set(report["trainProjects"]) & set(report["testProjects"]))
        self.assertEqual(artifact.evaluation.testRows, report["testRows"])
        with patch("config.settings.ML_DECISION_THRESHOLD", ""):
            default = await service.predict_defects(self.request.source_code)
        overridden = await service.predict_defects(self.request.source_code)
        self.assertEqual(default.decisionThreshold, report["threshold"])
        self.assertEqual(overridden.decisionThreshold, 0.5)
        self.assertEqual(default.defectProbability, overridden.defectProbability)

    async def test_missing_artifact(self):
        folder = Path(self.enterContext(tempfile.TemporaryDirectory()))
        service = PredictionService(folder / "missing.json")
        with self.assertRaisesRegex(PredictionError, "artifact is missing"):
            await service.predict_defects(self.request.source_code)
        self.assertEqual(service.status, "failed")

    async def test_prediction_survives_sonarqube_failure(self):
        with (
            patch("config.settings.SONARQUBE_ENABLED", True),
            patch("config.settings.LLM_ENABLED", False),
            patch("routers.analysis.sonarqube_service.analyze", new=AsyncMock(side_effect=RuntimeError("Scanner offline"))),
        ):
            result = await analyze_code(self.request)
        self.assertEqual(result.services_status["sonarqube"], "error")
        self.assertEqual(result.services_status["defect_prediction"], "completed")
        self.assertEqual(result.defectPrediction.integrationStatus, "completed")
        self.assertEqual(result.defectPrediction.datasetStatus, "labeled_dataset")
        self.assertEqual(result.defectPrediction.modelVersion, "v2")
        self.assertIn("averagePrecision", result.defectPrediction.metrics)
        self.assertEqual(len(result.defectPrediction.evaluation.testProjects), 3)
        self.assertIsNone(result.defectPrediction.sonarCyclomaticComplexity)
        self.assertIn("sonarCyclomaticComplexity", result.defectPrediction.unavailableFeatures)

    async def test_unsupported_language_keeps_provider_results(self):
        request = AnalyzeRequest(source_code="def calculate():\n    return 1", filename="calc.py", language="python")
        gemini = LlmReviewResultSchema(executiveSummary="Test review", findings=[], reviewerModel="fixture", latencySeconds=0)
        with (
            patch("routers.analysis.run_gemini", new=AsyncMock(return_value=(gemini, None))),
            patch("routers.analysis.run_sonarqube", new=AsyncMock(return_value=(None, None))),
            patch("routers.analysis.prediction_service.load_model", side_effect=AssertionError),
            patch("config.settings.XAI_ENABLED", True),
        ):
            result = await analyze_code(request)
        self.assertEqual(result.llmReview, gemini)
        self.assertEqual(result.explainability.status, "unavailable")
        self.assertEqual(result.defectPrediction.status, "not_configured")
        self.assertEqual(result.defectPrediction.datasetStatus, "unavailable")
        self.assertIsNone(result.defectPrediction.defectProbability)
        self.assertIsNone(result.defectPrediction.classification)
        self.assertEqual(result.defectPrediction.sourceFeatures["methods"], 1)

    async def test_prediction_error_is_sanitized_and_preserves_gemini(self):
        secret = "fake-secret-for-test"
        gemini = LlmReviewResultSchema(
            executiveSummary="Test review", findings=[], reviewerModel="fixture", latencySeconds=0
        )
        with (
            patch("routers.analysis.run_sonarqube", new=AsyncMock(return_value=(None, None))),
            patch("routers.analysis.run_gemini", new=AsyncMock(return_value=(gemini, None))),
            patch("routers.analysis.prediction_service.predict_defects", new=AsyncMock(side_effect=RuntimeError(secret))),
            self.assertLogs("routers.analysis", level="WARNING") as logs,
        ):
            result = await analyze_code(self.request)
        self.assertEqual(result.llmReview, gemini)
        self.assertEqual(result.services_status["defect_prediction"], "failed")
        self.assertIsNone(result.defectPrediction.defectProbability)
        self.assertTrue(result.defect_prediction_error)
        self.assertNotIn(secret, result.model_dump_json())
        self.assertNotIn(secret, "\n".join(logs.output))
