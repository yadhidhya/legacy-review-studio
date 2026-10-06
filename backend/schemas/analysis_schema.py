from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field, field_validator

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
        description="Programming language: java, python, cpp, typescript, or go"
    )
    project_name: Optional[str] = Field(
        default=None, 
        description="Optional name of the project or legacy module"
    )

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
    cyclomaticComplexity: int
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

class LlmPatchSchema(BaseModel):
    originalSnippet: str
    proposedSnippet: str
    diffSummary: str

class LlmFindingSchema(BaseModel):
    id: str
    category: str
    title: str
    severity: Literal["HIGH", "MEDIUM", "LOW"]
    lines: List[int]
    rootCause: str
    impactAnalysis: str
    recommendation: str
    confidence: float
    patch: Optional[LlmPatchSchema] = None

class LlmReviewResultSchema(BaseModel):
    executiveSummary: str
    hallucinationGroundingScore: float
    reviewerModel: str
    latencySeconds: float
    findings: List[LlmFindingSchema]
    integration_note: Optional[str] = None

class MetricComparisonSchema(BaseModel):
    metric: str
    sampleValue: float
    cleanBaseline: float
    defectiveBaseline: float
    unit: str
    status: Literal["ALARM", "ELEVATED", "NOMINAL"]
    description: str

class DefectPredictionResultSchema(BaseModel):
    defectProbability: float
    classification: Literal["DEFECT_PRONE", "CLEAN"]
    decisionThreshold: float = 0.50
    confidenceInterval: List[float]
    modelName: str
    trainedDataset: str
    metrics: Dict[str, float]
    metricsComparison: List[MetricComparisonSchema]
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

class AnalysisResponse(BaseModel):
    analysis_id: str
    status: str = "success"
    mode: str = "live_api"
    timestamp: str
    filename: str
    language: str
    lines_of_code: int
    services_status: Dict[str, str]
    message: str
    sonarqube: Optional[SonarQubeResultSchema] = None
    sonarqube_error: Optional[str] = None
    llmReview: Optional[LlmReviewResultSchema] = None
    defectPrediction: Optional[DefectPredictionResultSchema] = None
    xai: Optional[XaiExplanationResultSchema] = None

class HealthResponse(BaseModel):
    status: str = "ok"
    service: str
    version: str
    uptime_seconds: float
    services_readiness: Dict[str, str]
