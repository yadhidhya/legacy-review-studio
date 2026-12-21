export type SupportedLanguage = 'java' | 'python' | 'c' | 'cpp' | 'javascript' | 'typescript' | 'go' | 'rust';

export type SonarSeverity = 'BLOCKER' | 'CRITICAL' | 'MAJOR' | 'MINOR' | 'INFO';
export type SonarIssueType = 'BUG' | 'VULNERABILITY' | 'CODE_SMELL' | 'SECURITY_HOTSPOT';
export type SonarRating = 'A' | 'B' | 'C' | 'D' | 'E';

export interface SonarIssue {
  id: string;
  ruleId: string;
  title: string;
  description: string;
  severity: SonarSeverity;
  type: SonarIssueType;
  line: number;
  endLine?: number;
  effort: string;
  cwe?: string;
  remediationNote: string;
}

export interface SonarQubeResult {
  qualityGateStatus: 'PASSED' | 'FAILED' | 'WARNING';
  reliabilityRating: SonarRating;
  securityRating: SonarRating;
  maintainabilityRating: SonarRating;
  securityReviewRating: SonarRating;
  bugsCount: number;
  vulnerabilitiesCount: number;
  codeSmellsCount: number;
  securityHotspotsCount: number;
  technicalDebt: string;
  debtRatio: string;
  duplicatedLinesDensity: string;
  coverage: string;
  cyclomaticComplexity: number | null;
  cognitiveComplexity: number;
  issues: SonarIssue[];
  projectKey?: string;
  serverUrl?: string;
  dashboardUrl?: string;
  executionTimeSeconds?: number;
  integration_note?: string;
}

export interface SonarQubeStatus {
  server_url: string;
  is_online: boolean;
  server_version: string | null;
  auth_configured: boolean;
  scanner_detected: boolean;
  scanner_type: string | null;
  status_message: string;
}

export type LlmCategory = 
  | 'LOGICAL_BUG' 
  | 'SECURITY_RISK' 
  | 'CONCURRENCY_HAZARD' 
  | 'RESOURCE_LEAK' 
  | 'EDGE_CASE' 
  | 'PERFORMANCE';

export interface LlmFinding {
  id: string;
  category: LlmCategory;
  title: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  lines: [number, number];
  rootCause: string;
  impactAnalysis: string;
  recommendation: string;
  confidence: number; // 0 to 1
  patch?: {
    originalSnippet: string;
    proposedSnippet: string;
    diffSummary: string;
  };
}

export interface LlmReviewResult {
  executiveSummary: string;
  hallucinationGroundingScore: number; // e.g. 96.5%
  reviewerModel: string;
  latencySeconds: number;
  findings: LlmFinding[];
}

export interface LiveLlmFinding {
  title: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  lines: [] | [number] | [number, number];
  rootCause: string;
  recommendation: string;
}

export interface LiveLlmReviewResult {
  executiveSummary: string;
  reviewerModel: string;
  latencySeconds: number;
  findings: LiveLlmFinding[];
}

export interface MetricComparison {
  metric: string;
  sampleValue: number;
  cleanBaseline: number;
  defectiveBaseline: number;
  unit: string;
  status: 'ALARM' | 'ELEVATED' | 'NOMINAL';
  description: string;
}

export interface DefectPredictionResult {
  defectProbability: number; // 0.0 to 1.0
  classification: 'DEFECT_PRONE' | 'CLEAN';
  decisionThreshold: number; // default 0.50
  confidenceInterval: [number, number];
  modelName: string;
  trainedDataset: string;
  metrics: {
    aucRoc: number;
    precision: number;
    recall: number;
    f1Score: number;
    mcc: number; // Matthews Correlation Coefficient
    brierScore: number;
  };
  metricsComparison: MetricComparison[];
}

export interface ShapFeature {
  featureName: string;
  label: string;
  value: string | number;
  shapValue: number; // positive = pushes to defect-prone, negative = pushes to clean
  direction: 'INCREASES_DEFECT_RISK' | 'DECREASES_DEFECT_RISK';
  empiricalContext: string;
}

export interface XaiExplanationResult {
  explainerMethod: 'TreeSHAP' | 'LIME' | 'Integrated Gradients';
  baseExpectedValue: number; // E[f(x)], e.g. 0.28
  modelOutputScore: number; // f(x), e.g. 0.86
  features: ShapFeature[];
  lineSaliency: Record<number, number>; // line -> saliency weight (-1.0 to 1.0)
  counterfactualSynthesis: string;
  academicInterpretation: string;
}

export interface BenchmarkCase {
  id: string;
  title: string;
  filename: string;
  language: SupportedLanguage;
  benchmarkSource: string;
  description: string;
  sourceCode: string;
  sonarqube: SonarQubeResult;
  llmReview: LlmReviewResult;
  defectPrediction: DefectPredictionResult;
  xai: XaiExplanationResult;
}

export interface AnalysisHistoryItem {
  id: string;
  benchmarkId: string;
  projectName: string;
  filename: string;
  language: SupportedLanguage;
  date: string;
  timestamp: number;
  localTimestamp?: string | null;
  timeZone?: string | null;
  mode: 'LIVE_FASTAPI' | 'BENCHMARK_DEMO';
  defectProbability?: number | null;
  classification?: 'DEFECT_PRONE' | 'CLEAN' | 'PENDING_INTEGRATION';
  bugsCount?: number | null;
  vulnerabilitiesCount?: number | null;
  codeSmellsCount?: number | null;
  status: 'COMPLETED' | 'QUALITY_GATE_FAILED' | 'VERIFIED_CLEAN' | 'VALIDATED_CODE_ONLY';
  linesOfCode: number;
  stageNote?: string;
}

export interface LiveExplanation {
  status: 'completed' | 'failed' | 'unavailable' | 'not_configured' | 'model_loading';
  explainerName: string | null;
  modelName: string | null;
  datasetStatus: string | null;
  baseValue: number | null;
  predictedValue: number | null;
  defectProbability: number | null;
  contributions: { feature: string; label: string; value: number; shapValue: number;
    direction: 'increases_risk' | 'decreases_risk' | 'neutral'; explanation: string }[];
  topPositiveContributors: string[];
  topNegativeContributors: string[];
  limitations: string[];
  errorMessage: string | null;
}

export interface LiveDefectPrediction {
  status?: 'not_configured' | 'model_loading' | 'completed' | 'development_baseline' | 'failed' | null;
  defectProbability: number | null;
  classification: 'DEFECT_PRONE' | 'CLEAN' | null;
  decisionThreshold: number | null;
  modelName: string | null;
  modelVersion?: string | null;
  featureVersion?: string | null;
  language?: string | null;
  trainedDataset: string | null;
  datasetName?: string | null;
  datasetStatus: 'development_baseline' | 'labeled_dataset' | 'unavailable';
  artifactId?: string | null;
  metrics?: Record<string, number> | null;
  evaluation?: { testProjects: string[]; testRows: number; threshold: number } | null;
  trainingRows?: number | null;
  features: Record<string, number>;
  sourceFeatures?: Record<string, number>;
  unavailableFeatures?: string[];
  sonarCyclomaticComplexity?: number | null;
  integrationStatus: 'completed' | 'not_configured' | 'model_loading' | 'failed';
  errorMessage?: string | null;
}

export interface StaticFinding {
  rule: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
  line: number | null;
  end_line: number | null;
}

export interface StaticAnalysisResult {
  engine: string;
  status: 'completed' | 'failed' | 'unavailable';
  findings: StaticFinding[];
  message?: string | null;
  duration_seconds?: number | null;
}

export interface LiveAnalysisResult {
  saved?: boolean;
  project_name?: string | null;
  analysis_id: string;
  status: string;
  mode: 'live_api';
  timestamp: string;
  local_timestamp?: string | null;
  time_zone?: string | null;
  filename: string;
  language: SupportedLanguage;
  lines_of_code: number;
  services_status: {
    api_server: string;
    code_ingestion: string;
    sonarqube: string;
    static_analysis?: StaticAnalysisResult['status'];
    llm_review: string;
    defect_prediction: string;
    xai_explainer: string;
  };
  message: string;
  static_analysis?: StaticAnalysisResult | null;
  boundary_findings?: StaticFinding[];
  sonarqube?: SonarQubeResult | null;
  sonarqube_error?: string | null;
  llmReview?: LiveLlmReviewResult | null;
  llm_error?: string | null;
  defectPrediction?: LiveDefectPrediction | null;
  defect_prediction_error?: string | null;
  xai?: XaiExplanationResult | null;
  explainability?: LiveExplanation | null;
}

export interface AppSettings {
  staticRuleProfile: string;
  xaiEngine: 'TreeSHAP' | 'LIME' | 'Integrated Gradients';
  legacySystemModernizationMode: boolean;
}

