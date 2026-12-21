"""Independent-feature SHAP on the same log-odds scale as the portable model."""

import asyncio
import hashlib
import json
import logging
import math
from importlib.util import find_spec
from pathlib import Path
from threading import Lock

from config import settings
from schemas.analysis_schema import Contribution, LiveExplanation
from services.prediction_service import FEATURE_NAMES, extract_java_features, prediction_service

BACKGROUND = Path(__file__).resolve().parents[1] / "data/java_defect_development_v1.json"
LABELS = dict(zip(FEATURE_NAMES, (
    "Code lines", "Blank lines", "Comment lines", "Branch markers", "Loops",
    "Methods", "Maximum brace depth", "Catch handlers", "Numeric literals",
), strict=True))


class XAIService:
    def __init__(self):
        self._lock = Lock()
        self._explainer = None
        self._state = None

    @property
    def status(self):
        if not settings.XAI_ENABLED or not settings.ML_MODEL_ENABLED:
            return "not_configured"
        if self._state is not None:
            return self._state
        if prediction_service.status in {"completed", "development_baseline"} and find_spec("shap") and find_spec("numpy"):
            return "on Java reviews"
        return "unavailable"

    def _load(self):
        with self._lock:
            if self._explainer is None:
                self._state = "model_loading"
                try:
                    import numpy as np
                    import shap

                    model = prediction_service.load_model()
                    if model.backgroundMean is not None:
                        # Independent linear SHAP depends only on the training feature means.
                        rows = np.array([model.backgroundMean])
                    else:
                        raw = BACKGROUND.read_bytes()
                        if hashlib.sha256(raw).hexdigest() != model.datasetSha256:
                            raise ValueError("Background does not match model")
                        samples = json.loads(raw)["samples"]
                        features = [extract_java_features(row["source"]) for row in samples]
                        rows = np.array([[row[k] for k in FEATURE_NAMES] for row in features])
                    weights = np.array([model.weights[k] for k in FEATURE_NAMES])
                    masker = shap.maskers.Independent(rows, max_samples=len(rows))
                    self._explainer = shap.LinearExplainer((weights, model.intercept), masker)
                except (ImportError, FileNotFoundError):
                    self._state = "unavailable"
                    raise
                except Exception:
                    self._state = "failed"
                    raise
                self._state = "completed"
            return self._explainer

    async def explain(self, prediction):
        if not settings.XAI_ENABLED or not settings.ML_MODEL_ENABLED:
            return LiveExplanation(status="not_configured", errorCode="disabled",
                                   errorMessage="SHAP is disabled in the backend configuration.")
        if prediction is None or prediction.defectProbability is None:
            return LiveExplanation(status="unavailable", errorCode="prediction_unavailable",
                                   errorMessage="SHAP explanations are available for Java reviews with a completed defect prediction.")
        try:
            return await asyncio.to_thread(self._explain, prediction)
        except (ImportError, FileNotFoundError):
            return LiveExplanation(status="unavailable", errorCode="resources_unavailable",
                                   errorMessage="Install the backend requirements and check the training reference data.")
        except Exception:
            logging.getLogger(__name__).warning("SHAP explanation failed.")
            return LiveExplanation(status="failed", errorCode="explanation_failed",
                                   errorMessage="The model explanation could not be verified.")

    def _explain(self, prediction):
        import numpy as np

        model = prediction_service.load_model()
        if prediction.artifactId != model.artifact_id:
            raise ValueError("Explanation artifact differs from prediction artifact")
        explainer = self._load()
        vector = np.array([[prediction.features[name] for name in FEATURE_NAMES]])
        values = explainer.shap_values(vector)[0]
        base = float(explainer.expected_value)
        total = base + math.fsum(values)
        expected = model.intercept + math.fsum(model.weights[k] * prediction.features[k] for k in FEATURE_NAMES)
        if not math.isclose(total, expected, abs_tol=1e-9) or not math.isclose(
            model.probability(prediction.features), prediction.defectProbability, abs_tol=1e-12
        ):
            raise ValueError("Explanation differs from prediction")
        rows = []
        for name, value in zip(FEATURE_NAMES, values, strict=True):
            direction, verb = ("increases_risk", "raised") if value > 0 else (
                ("decreases_risk", "lowered") if value < 0 else ("neutral", "did not change")
            )
            rows.append(Contribution(feature=name, label=LABELS[name], value=prediction.features[name],
                                     shapValue=value, direction=direction,
                                     explanation=f"{LABELS[name]} {verb} the model score relative to the reference samples."))
        rows.sort(key=lambda row: -abs(row.shapValue))
        return LiveExplanation(
            status="completed", explainerName="SHAP LinearExplainer", modelName=model.modelName,
            datasetStatus=model.datasetStatus, baseValue=base, predictedValue=total,
            defectProbability=prediction.defectProbability, contributions=rows,
            topPositiveContributors=[r.feature for r in rows if r.shapValue > 0][:3],
            topNegativeContributors=[r.feature for r in rows if r.shapValue < 0][:3],
            limitations=["The explanation describes file-level model behavior. It cannot locate or confirm a bug.",
                         "Contributions use training feature averages as a reference and treat features independently."],
        )


xai_service = XAIService()
