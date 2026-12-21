"""Features and inference for the versioned Java defect-prediction baseline."""

import asyncio
import hashlib
import math
import re
from pathlib import Path
from threading import Lock
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, model_validator

from config import settings
from schemas.analysis_schema import DefectPredictionResultSchema
from services.source_features import SOURCE_FEATURES, extract_source_features


MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "defect_model_v1.json"
JAVA_RELEASE_MODEL_PATH = MODEL_PATH.with_name("defect_model_v2.json")
MODEL_REGISTRY = {"java": JAVA_RELEASE_MODEL_PATH}
FEATURE_NAMES = (
    "linesOfCode", "blankLines", "commentLines", "branches", "loops",
    "methods", "maxBraceDepth", "exceptionHandlers", "numericLiterals",
)
JAVA_TOKENS = re.compile(
    r'(?P<comment>//[^\n]*|/\*[\s\S]*?(?:\*/|\Z))'
    r'|(?P<literal>"""[\s\S]*?(?:"""|\Z)|"(?:\\.|[^"\\\n])*"|'
    r"'(?:\\.|[^'\\\n])*')"
)
METHOD = re.compile(
    # Token boundaries are unambiguous. Keep their quantifiers possessive so
    # a long non-declaration can't repeatedly backtrack within each token.
    r"(?:^|[;{}])\s*+(?:[\w$<>,.?\[\]]++\s++)+"
    r"(?!(?:if|for|while|switch|catch|synchronized)\s*+\()[\w$]++\s*+"
    r"\([^(){}]*+\)\s*+(?:throws\s++[\w$.,\s]++)?\{"
)
NUMBER = re.compile(
    r"(?<![\w$])(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|"
    r"(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?)"
    r"[fFdDlL]?(?![\w$])"
)


def extract_java_features(source: str) -> dict[str, int]:
    """Count lightweight source metrics without counting tokens inside comments or strings."""
    # Mark comments with a one-character placeholder so blank and comment-only
    # lines stay distinct. Preserve line breaks through multiline tokens.
    def mask(match: re.Match[str]) -> str:
        marker = "\0" if match.lastgroup == "comment" else "'_'"
        return "\n".join(marker for _ in match[0].split("\n"))

    masked = JAVA_TOKENS.sub(mask, source)
    comment_lines = sum("\0" in line for line in masked.splitlines())
    code = masked.replace("\0", " ")
    depth = max_depth = 0
    for brace in re.findall(r"[{}]", code):
        depth = depth + 1 if brace == "{" else max(0, depth - 1)
        max_depth = max(depth, max_depth)

    return {
        "linesOfCode": sum(bool(line.strip()) for line in code.splitlines()),
        "blankLines": sum(not line.strip() for line in source.splitlines()),
        "commentLines": comment_lines,
        "branches": len(re.findall(r"\b(?:if|case|switch)\b|&&|\|\||\?", code)),
        "loops": len(re.findall(r"\b(?:for|while)\b", code)),
        "methods": len(METHOD.findall(code)),
        "maxBraceDepth": max_depth,
        "exceptionHandlers": len(re.findall(r"\bcatch\b", code)),
        "numericLiterals": len(NUMBER.findall(code)),
    }


class ModelEvaluation(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    testProjects: list[str]
    testRows: int = Field(gt=0)
    threshold: float = Field(gt=0, lt=1)
    metrics: dict[str, FiniteFloat]


class ModelArtifact(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    schemaVersion: Literal[1, 2]
    featureVersion: Literal["java-static-v1"]
    datasetStatus: Literal["development_baseline", "labeled_dataset"]
    datasetName: str
    datasetSha256: str
    trainingRows: int = Field(gt=0)
    modelName: str
    weights: dict[str, FiniteFloat]
    intercept: FiniteFloat
    datasetRevision: str | None = None
    featureOrder: list[str] | None = None
    backgroundMean: list[FiniteFloat] | None = None
    evaluation: ModelEvaluation | None = None

    @model_validator(mode="after")
    def validate_artifact(self):
        if set(self.weights) != set(FEATURE_NAMES):
            raise ValueError("Unexpected feature schema")
        if self.schemaVersion == 1:
            if self.datasetStatus != "development_baseline":
                raise ValueError("Version 1 requires a development dataset")
        elif (
            self.datasetStatus != "labeled_dataset" or not self.datasetRevision
            or self.featureOrder != list(FEATURE_NAMES)
            or len(self.backgroundMean or []) != len(FEATURE_NAMES)
            or self.evaluation is None or not self.evaluation.testProjects or not self.evaluation.metrics
        ):
            raise ValueError("Version 2 requires a matching feature order and evaluation metadata")
        return self

    @property
    def artifact_id(self) -> str:
        return hashlib.sha256(self.model_dump_json(exclude_none=True).encode()).hexdigest()

    def probability(self, values: dict[str, int]) -> float:
        logit = self.intercept + math.fsum(self.weights[name] * values[name] for name in FEATURE_NAMES)
        exponent = math.exp(-abs(logit))
        return 1 / (1 + exponent) if logit >= 0 else exponent / (1 + exponent)


class PredictionError(Exception):
    """Prediction unavailable without exposing backend configuration."""


class PredictionService:
    def __init__(self, path: Path = MODEL_REGISTRY["java"]):
        self.path = path
        self._model: ModelArtifact | None = None
        self._lock = Lock()
        self._state = "not_configured"

    @property
    def status(self) -> str:
        return self._state if settings.ML_MODEL_ENABLED else "not_configured"

    def load_model(self) -> ModelArtifact:
        with self._lock:
            if self._model is not None:
                return self._model
            self._state = "model_loading"
            try:
                model = ModelArtifact.model_validate_json(self.path.read_bytes())
            except FileNotFoundError:
                self._state = "failed"
                raise PredictionError("The model artifact is missing. Check the model training instructions.") from None
            except (OSError, ValueError):
                self._state = "failed"
                raise PredictionError("The model artifact could not be loaded. Check the model training instructions.") from None
            self._model = model
            self._state = "development_baseline" if model.datasetStatus == "development_baseline" else "completed"
            return model

    async def warm_up(self) -> None:
        if settings.ML_MODEL_ENABLED:
            await asyncio.to_thread(self.load_model)

    async def predict_defects(self, source_code: str, language: str = "java") -> DefectPredictionResultSchema:
        return await asyncio.to_thread(self._predict, source_code, language)

    def _predict(self, source_code: str, language: str) -> DefectPredictionResultSchema:
        if language not in MODEL_REGISTRY:
            source_features = extract_source_features(source_code, language)
            return DefectPredictionResultSchema(
                status="not_configured", integrationStatus="not_configured", language=language,
                decisionThreshold=None, datasetStatus="unavailable", sourceFeatures=source_features,
                unavailableFeatures=[name for name in SOURCE_FEATURES if name not in source_features],
                errorMessage=f"ML prediction is not configured for {language}. Other review results are shown separately.",
            )
        model = self.load_model()
        try:
            default_threshold = model.evaluation.threshold if model.evaluation else 0.5
            threshold = float(settings.ML_DECISION_THRESHOLD or default_threshold)
            if not 0 < threshold < 1:
                raise ValueError("Threshold must be between zero and one")
        except ValueError:
            raise PredictionError("Set ML_DECISION_THRESHOLD to a number between 0 and 1.") from None

        features = extract_java_features(source_code)
        source_features = extract_source_features(source_code, language, features)
        probability = model.probability(features)
        return DefectPredictionResultSchema(
            status="development_baseline" if model.datasetStatus == "development_baseline" else "completed",
            defectProbability=probability,
            classification="DEFECT_PRONE" if probability >= threshold else "CLEAN",
            decisionThreshold=threshold,
            modelName=model.modelName,
            modelVersion=f"v{model.schemaVersion}", featureVersion=model.featureVersion,
            language=language, datasetName=model.datasetName, artifactId=model.artifact_id,
            trainedDataset=model.datasetName,
            datasetStatus=model.datasetStatus,
            trainingRows=model.trainingRows,
            metrics=model.evaluation.metrics if model.evaluation else None,
            evaluation=model.evaluation.model_dump(exclude={"metrics"}) if model.evaluation else None,
            features=features,
            sourceFeatures=source_features,
            unavailableFeatures=[name for name in SOURCE_FEATURES if name not in source_features],
            integrationStatus="completed",
        )


prediction_service = PredictionService()
