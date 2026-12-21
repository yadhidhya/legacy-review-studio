from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, FiniteFloat, field_validator

class AnalyzeRequest(BaseModel):
    source_code: str = Field(
        ..., 
        min_length=1, 
        max_length=500_000, 
        description="Source code content to be analyzed"
    )
    filename: str = Field(
        ..., 
        min_length=1, 
        max_length=255, 
        description="Name of the file including extension (e.g., BisectionSolver.java)"
    )
    language: str = Field(
        ..., 
        description="Programming language: java, python, c, cpp, javascript, typescript, go, or rust"
    )
    project_name: Optional[str] = Field(
        default=None, 
        description="Optional name of the project or legacy module"
    )
    include_gemini: Optional[bool] = None
    time_zone: Optional[str] = Field(default=None, max_length=100)

    @field_validator("language")
    @classmethod
    def validate_language(cls, v: str) -> str:
        valid_languages = {"java", "python", "cpp", "c", "typescript", "javascript", "go", "rust"}
        normalized = v.strip().lower()
        if normalized not in valid_languages:
            raise ValueError(f"Unsupported language '{v}'. Supported: {', '.join(sorted(valid_languages))}")
        return normalized

    @field_validator("source_code")
    @classmethod
    def validate_source_code_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("source_code cannot be empty or only whitespace")
        return v

# --- Component Results Schemas ---

class SonarIssueSchema(BaseModel):
    id: str
    ruleId: str
    title: str
    description: str
    severity: Literal["BLOCKER", "CRITICAL", "MAJOR", "MINOR", "INFO"]
    type: Literal["BUG", "VULNERABILITY", "CODE_SMELL", "SECURITY_HOTSPOT"]
    line: int
    endLine: Optional[int] = None
    effort: str
    cwe: Optional[str] = None
    remediationNote: str

class SonarQubeResultSchema(BaseModel):
    qualityGateStatus: Literal["PASSED", "FAILED", "WARNING"]
    reliabilityRating: Literal["A", "B", "C", "D", "E"]
    securityRating: Literal["A", "B", "C", "D", "E"]
    maintainabilityRating: Literal["A", "B", "C", "D", "E"]
    securityReviewRating: Literal["A", "B", "C", "D", "E"]
    bugsCount: int
    vulnerabilitiesCount: int
    codeSmellsCount: int
    securityHotspotsCount: int
    technicalDebt: str
    debtRatio: str
    duplicatedLinesDensity: str
    coverage: str
    cyclomaticComplexity: Optional[int] = None
    cognitiveComplexity: int
    issues: List[SonarIssueSchema]
    integration_note: Optional[str] = None
    projectKey: Optional[str] = None
    serverUrl: Optional[str] = None
    dashboardUrl: Optional[str] = None
    executionTimeSeconds: Optional[float] = None

class SonarQubeStatusResponse(BaseModel):
    server_url: str
    is_online: bool
    server_version: Optional[str] = None
    auth_configured: bool
    scanner_detected: bool
    scanner_type: Optional[str] = None
    status_message: str

class LlmFindingSchema(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", str_strip_whitespace=True)

    title: str
    severity: Literal["HIGH", "MEDIUM", "LOW"]
    lines: List[int] = Field(max_length=2, description="Empty, one line, or an inclusive start and end line (1-based).")
    rootCause: str
    recommendation: str

    @field_validator("title", "rootCause", "recommendation")
    @classmethod
    def validate_finding_text(cls, value: str) -> str:
        if not value:
            raise ValueError("Finding text must be nonempty")
        return value

class LlmReviewContentSchema(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", str_strip_whitespace=True)

    executiveSummary: str
    findings: List[LlmFindingSchema]

    @field_validator("executiveSummary")
    @classmethod
    def validate_summary(cls, value: str) -> str:
        if not value:
            raise ValueError("Review summary must be nonempty")
        return value

class LlmReviewResultSchema(LlmReviewContentSchema):
    reviewerModel: str
    latencySeconds: float

class MetricComparisonSchema(BaseModel):
    metric: str
    sampleValue: float
    cleanBaseline: float
    defectiveBaseline: float
    unit: str
    status: Literal["ALARM", "ELEVATED", "NOMINAL"]
    description: str

PredictionStatus = Literal["not_configured", "model_loading", "completed", "development_baseline", "failed"]


class DefectEvaluationSchema(BaseModel):
    testProjects: list[str]
    testRows: int
    threshold: float


class DefectPredictionResultSchema(BaseModel):
    status: Optional[PredictionStatus] = None
    defectProbability: Optional[FiniteFloat] = None
    classification: Optional[Literal["DEFECT_PRONE", "CLEAN"]] = None
    decisionThreshold: Optional[float] = 0.50
    confidenceInterval: Optional[List[float]] = None
    modelName: Optional[str] = None
    modelVersion: Optional[str] = None
    featureVersion: Optional[str] = None
    language: Optional[str] = None
    trainedDataset: Optional[str] = None
    datasetName: Optional[str] = None
    artifactId: Optional[str] = None
    metrics: Optional[Dict[str, float]] = None
    evaluation: Optional[DefectEvaluationSchema] = None
    metricsComparison: Optional[List[MetricComparisonSchema]] = None
    datasetStatus: Literal["development_baseline", "labeled_dataset", "unavailable"] = "development_baseline"
    trainingRows: Optional[int] = None
    features: Dict[str, int] = Field(default_factory=dict)
    sourceFeatures: Dict[str, int | float] = Field(default_factory=dict)
    unavailableFeatures: List[str] = Field(default_factory=list)
    sonarCyclomaticComplexity: Optional[int] = None
    integrationStatus: Literal["not_configured", "model_loading", "completed", "failed"] = "completed"
    errorMessage: Optional[str] = None
    integration_note: Optional[str] = None

class ShapFeatureSchema(BaseModel):
    featureName: str
    label: str
    value: Any
    shapValue: float
    direction: Literal["INCREASES_DEFECT_RISK", "DECREASES_DEFECT_RISK"]
    empiricalContext: str

class XaiExplanationResultSchema(BaseModel):
    explainerMethod: str
    baseExpectedValue: float
    modelOutputScore: float
    features: List[ShapFeatureSchema]
    lineSaliency: Dict[int, float]
    counterfactualSynthesis: str
    academicInterpretation: str
    integration_note: Optional[str] = None

# --- Main API Response ---

class Contribution(BaseModel):
    feature: str
    label: str
    value: int
    shapValue: FiniteFloat
    direction: Literal["increases_risk", "decreases_risk", "neutral"]
    explanation: str


class LiveExplanation(BaseModel):
    status: Literal["not_configured", "model_loading", "completed", "failed", "unavailable"]
    explainerName: Optional[str] = None
    modelName: Optional[str] = None
    datasetStatus: Optional[str] = None
    outputUnits: Literal["log_odds"] = "log_odds"
    baseValue: Optional[FiniteFloat] = None
    predictedValue: Optional[FiniteFloat] = None
    defectProbability: Optional[FiniteFloat] = None
    contributions: List[Contribution] = Field(default_factory=list)
    topPositiveContributors: List[str] = Field(default_factory=list)
    topNegativeContributors: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)
    errorCode: Optional[str] = None
    errorMessage: Optional[str] = None

class StaticFinding(BaseModel):
    rule: str
    message: str
    severity: Literal["error", "warning", "info"]
    line: Optional[int] = None
    end_line: Optional[int] = None


class StaticAnalysisResult(BaseModel):
    engine: str
    status: Literal["completed", "failed", "unavailable"]
    findings: List[StaticFinding] = Field(default_factory=list)
    message: Optional[str] = None
    duration_seconds: Optional[FiniteFloat] = None


class AnalysisResponse(BaseModel):
    project_name: Optional[str] = None
    saved: bool = False
    analysis_id: str
    status: str = "success"
    mode: str = "live_api"
    timestamp: str
    local_timestamp: Optional[str] = None
    time_zone: Optional[str] = None
    filename: str
    language: str
    lines_of_code: int
    services_status: Dict[str, str]
    message: str
    static_analysis: Optional[StaticAnalysisResult] = None
    boundary_findings: List[StaticFinding] = Field(default_factory=list)
    sonarqube: Optional[SonarQubeResultSchema] = None
    sonarqube_error: Optional[str] = None
    llmReview: Optional[LlmReviewResultSchema] = None
    llm_error: Optional[str] = None
    defectPrediction: Optional[DefectPredictionResultSchema] = None
    defect_prediction_error: Optional[str] = None
    xai: Optional[XaiExplanationResultSchema] = None
    explainability: Optional[LiveExplanation] = None

class HealthResponse(BaseModel):
    status: str = "ok"
    service: str
    version: str
    uptime_seconds: float
    services_readiness: Dict[str, str]
