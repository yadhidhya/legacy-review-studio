import React, { useState } from 'react';
import { 
  AlertOctagon, 
  AlertTriangle, 
  Bug, 
  ShieldAlert, 
  ShieldCheck, 
  Sparkles, 
  CheckCircle2, 
  Filter, 
  Search, 
  ChevronRight, 
  Terminal, 
  Zap, 
  Copy, 
  Check, 
  ArrowUpRight,
  ExternalLink,
  Layers,
  Clock,
  CircleDot,
  Server,
  FlaskConical,
  FileCode2,
  Info
} from 'lucide-react';
import { BenchmarkCase, SonarIssue, LlmFinding, SonarSeverity, LiveAnalysisResult } from '../types';
import { SonarQubeSection } from './SonarQubeSection';

interface AnalysisResultsViewProps {
  currentBenchmark: BenchmarkCase;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  liveAnalysisResult: LiveAnalysisResult | null;
  onSelectLine: (line: number) => void;
  onApplyPatch?: (findingId: string, snippet: string) => void;
  onNavigateToCodeReview: () => void;
  isLoading?: boolean;
  liveError?: string | null;
  onRunAnalysis?: () => void;
}

export const AnalysisResultsView: React.FC<AnalysisResultsViewProps> = ({
  currentBenchmark,
  analysisMode,
  liveAnalysisResult,
  onSelectLine,
  onApplyPatch,
  onNavigateToCodeReview,
  isLoading = false,
  liveError,
  onRunAnalysis
}) => {
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'SONARQUBE' | 'LLM' | 'COMBINED'>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedPatchId, setCopiedPatchId] = useState<string | null>(null);
  const [appliedPatches, setAppliedPatches] = useState<Record<string, boolean>>({});

  // IF IN LIVE FASTAPI MODE
  if (analysisMode === 'live_fastapi') {
    // 1. Loading state while analysis is actively executing
    if (isLoading) {
      return (
        <div className="space-y-6">
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <span className="font-bold text-indigo-950 text-sm">
                  Live FastAPI Analysis Pipeline
                </span>
                <p className="text-slate-600 text-[11px] mt-0.5">
                  Analysis in progress on backend and local engine services...
                </p>
              </div>
            </div>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 self-start sm:self-center">
              PROCESSING
            </span>
          </div>

          <section className="bg-white border border-slate-200 rounded-lg p-8 shadow-2xs text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-bold text-slate-900">
                Running Live Analysis Pipeline...
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                FastAPI is ingesting source code, executing SonarScanner, and querying the local SonarQube server.
              </p>
            </div>
          </section>
        </div>
      );
    }

    const hasLiveSonar = !!liveAnalysisResult?.sonarqube;

    return (
      <div className="space-y-6">
        {/* Backend Mode Banner */}
        <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Server className="w-5 h-5 text-indigo-600 shrink-0" />
            <div>
              <span className="font-bold text-indigo-950 text-sm">
                Live FastAPI Analysis Pipeline
              </span>
              <p className="text-slate-600 text-[11px] mt-0.5">
                Displays only data genuinely computed and returned by the Python FastAPI backend.
              </p>
            </div>
          </div>
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 self-start sm:self-center">
            LIVE MODE
          </span>
        </div>

        {/* Global Live Error if any */}
        {liveError && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Analysis Pipeline Execution Error:</span>
            </div>
            <p className="font-mono text-[11px] bg-white/80 p-3 rounded border border-rose-200 break-words leading-relaxed">
              {liveError}
            </p>
          </div>
        )}

        {/* Live Code Ingestion Receipt if available */}
        {liveAnalysisResult ? (
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  FastAPI Submission Confirmed
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1.5">
                  Audit Run: {liveAnalysisResult.analysis_id}
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {liveAnalysisResult.timestamp}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-slate-400 font-mono text-[10px] block">SOURCE FILE</span>
                <span className="font-bold font-mono text-slate-900 text-sm">{liveAnalysisResult.filename}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-slate-400 font-mono text-[10px] block">TARGET LANGUAGE</span>
                <span className="font-bold uppercase text-slate-900 text-sm">{liveAnalysisResult.language}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-slate-400 font-mono text-[10px] block">VALIDATED LINES OF CODE</span>
                <span className="font-bold font-mono text-slate-900 text-sm">{liveAnalysisResult.lines_of_code} LOC</span>
              </div>
            </div>

            <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded border border-slate-100 leading-relaxed font-mono">
              {liveAnalysisResult.message}
            </p>
          </div>
        ) : null}

        {/* If live SonarQube analysis succeeded, render real results */}
        {hasLiveSonar && liveAnalysisResult?.sonarqube ? (
          <div className="space-y-6">
            <SonarQubeSection
              data={liveAnalysisResult.sonarqube}
              analysisMode="live_fastapi"
              liveSonarData={liveAnalysisResult.sonarqube}
              onSelectLine={onSelectLine}
              onRunAnalysis={onRunAnalysis}
            />

            {/* Modules Status Cards with clear state distinction */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-2">
              <span className="font-bold text-slate-800 block text-xs uppercase tracking-wide">
                Analysis Modules Status:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 font-mono text-[11px]">
                <div className="bg-white p-2.5 rounded border border-emerald-200 bg-emerald-50/20">
                  <span className="text-slate-400 block text-[10px]">SONARQUBE</span>
                  <span className="font-bold text-emerald-700">REAL RESULTS</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Live metrics displayed</span>
                </div>
                <div className="bg-white p-2.5 rounded border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">LLM CODE REVIEW</span>
                  <span className="font-bold text-slate-600">NOT IMPLEMENTED YET</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">No fake metrics</span>
                </div>
                <div className="bg-white p-2.5 rounded border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">DEFECT PREDICTION</span>
                  <span className="font-bold text-slate-600">NOT IMPLEMENTED YET</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">No fake probabilities</span>
                </div>
                <div className="bg-white p-2.5 rounded border border-slate-200">
                  <span className="text-slate-400 block text-[10px]">SHAP / XAI</span>
                  <span className="font-bold text-slate-600">NOT IMPLEMENTED YET</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">No fake Shapley values</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* When no live analysis results have been run yet or SonarQube produced diagnostic */
          <section className="bg-white border border-slate-200 rounded-lg p-8 shadow-2xs text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 text-slate-600 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6" />
            </div>

            <div className="space-y-1.5 max-w-lg mx-auto">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide">
                {liveAnalysisResult?.sonarqube_error ? 'LIVE SONARQUBE EXECUTION NOTICE' : 'READY FOR LIVE ANALYSIS'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                SonarQube Static Analysis is implemented. Run Live Analysis to generate results from the local SonarQube server at http://localhost:9000.
              </p>
            </div>

            {liveAnalysisResult?.sonarqube_error && (
              <div className="max-w-md mx-auto p-3 bg-rose-50 border border-rose-200 rounded-lg text-left text-xs text-rose-800 space-y-1">
                <span className="font-bold block">SonarQube Engine Diagnostic:</span>
                <p className="font-mono text-[11px] break-words">{liveAnalysisResult.sonarqube_error}</p>
              </div>
            )}

            <div className="max-w-md mx-auto p-4 bg-slate-50 rounded-lg border border-slate-200 text-left text-xs space-y-2.5">
              <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                Module Implementation Status:
              </span>
              <ul className="space-y-2 text-slate-700 font-medium">
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    SonarQube static analysis
                  </span>
                  <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    IMPLEMENTED
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    LLM semantic code review
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    NOT IMPLEMENTED YET
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    ML defect prediction
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    NOT IMPLEMENTED YET
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    SHAP explainability
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    NOT IMPLEMENTED YET
                  </span>
                </li>
              </ul>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2">
              {onRunAnalysis && (
                <button
                  onClick={onRunAnalysis}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-medium transition-colors"
                >
                  <Server className="w-4 h-4" />
                  <span>Run Live Analysis</span>
                </button>
              )}
              <button
                onClick={onNavigateToCodeReview}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition-colors"
              >
                <FileCode2 className="w-4 h-4" />
                <span>Go to Code Review Workspace</span>
              </button>
            </div>
          </section>
        )}
      </div>
    );
  }

  // BENCHMARK DEMO MODE: Render Benchmark Findings with explicit Demonstration Banner
  const isDefectProne = currentBenchmark.defectPrediction.classification === 'DEFECT_PRONE';
  const defectScore = (currentBenchmark.defectPrediction.defectProbability * 100).toFixed(1);
  const sonarIssues = currentBenchmark.sonarqube.issues;
  const llmFindings = currentBenchmark.llmReview.findings;

  type UnifiedIssue = {
    id: string;
    source: 'SONARQUBE' | 'LLM' | 'COMBINED';
    title: string;
    description: string;
    severity: 'CRITICAL' | 'HIGH' | 'MAJOR' | 'MEDIUM' | 'MINOR' | 'LOW';
    type: string;
    line: number;
    endLine?: number;
    file: string;
    ruleOrCategory: string;
    remediation: string;
    patch?: {
      originalSnippet: string;
      proposedSnippet: string;
      diffSummary: string;
    };
  };

  const unifiedList: UnifiedIssue[] = [
    ...sonarIssues.map((si) => ({
      id: si.id,
      source: 'SONARQUBE' as const,
      title: si.title,
      description: si.description,
      severity: (si.severity === 'BLOCKER' ? 'CRITICAL' : si.severity) as UnifiedIssue['severity'],
      type: si.type.replace('_', ' '),
      line: si.line,
      endLine: si.endLine,
      file: currentBenchmark.filename,
      ruleOrCategory: si.ruleId,
      remediation: si.remediationNote
    })),
    ...llmFindings.map((lf) => ({
      id: lf.id,
      source: 'LLM' as const,
      title: lf.title,
      description: `${lf.rootCause} ${lf.impactAnalysis}`,
      severity: lf.severity as UnifiedIssue['severity'],
      type: lf.category.replace(/_/g, ' '),
      line: lf.lines[0],
      endLine: lf.lines[1],
      file: currentBenchmark.filename,
      ruleOrCategory: lf.category,
      remediation: lf.recommendation,
      patch: lf.patch
    }))
  ];

  const filteredIssues = unifiedList.filter((issue) => {
    if (sourceFilter === 'SONARQUBE' && issue.source !== 'SONARQUBE') return false;
    if (sourceFilter === 'LLM' && issue.source !== 'LLM') return false;
    if (sourceFilter === 'COMBINED' && (issue.severity !== 'CRITICAL' && issue.severity !== 'HIGH')) return false;

    if (severityFilter !== 'ALL') {
      if (severityFilter === 'CRITICAL' && issue.severity !== 'CRITICAL' && issue.severity !== 'HIGH') return false;
      if (severityFilter === 'MAJOR' && issue.severity !== 'MAJOR' && issue.severity !== 'MEDIUM') return false;
      if (severityFilter === 'MINOR' && issue.severity !== 'MINOR' && issue.severity !== 'LOW') return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match = `${issue.title} ${issue.description} ${issue.ruleOrCategory} ${issue.type}`.toLowerCase();
      if (!match.includes(q)) return false;
    }

    return true;
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPatchId(id);
    setTimeout(() => setCopiedPatchId(null), 2000);
  };

  const handleApply = (id: string, snippet: string) => {
    if (onApplyPatch) {
      onApplyPatch(id, snippet);
      setAppliedPatches((prev) => ({ ...prev, [id]: true }));
    }
  };

  const getSeverityBadge = (severity: UnifiedIssue['severity']) => {
    switch (severity) {
      case 'CRITICAL':
      case 'HIGH':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'MAJOR':
      case 'MEDIUM':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Prominent Benchmark Demonstration Banner */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <FlaskConical className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-amber-950 text-sm">
                BENCHMARK / DEMONSTRATION DATA
              </span>
              <span className="text-[10px] font-mono px-2 py-0.2 rounded font-bold bg-amber-200/80 text-amber-900 border border-amber-300">
                NOT A LIVE SCAN
              </span>
            </div>
            <p className="text-slate-600 text-[11px] mt-0.5">
              The metrics below are reference ground-truth data from the empirical software engineering benchmark ({currentBenchmark.benchmarkSource}).
            </p>
          </div>
        </div>
      </div>

      {/* Top Overall Risk Gauge & Summary Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Risk Meter Box */}
          <div className="flex items-center gap-5">
            <div className={`w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center shrink-0 text-center ${
              isDefectProne 
                ? 'border-rose-500 bg-rose-50 text-rose-950' 
                : 'border-emerald-500 bg-emerald-50 text-emerald-950'
            }`}>
              <span className="text-2xl font-bold font-mono tracking-tight tabular-nums">
                {defectScore}%
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {isDefectProne ? 'High Risk' : 'Low Risk'}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  isDefectProne ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  BENCHMARK GROUND TRUTH: {isDefectProne ? 'DEFECT-PRONE' : 'VERIFIED CLEAN'}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-xs text-slate-500 font-mono">
                  File: {currentBenchmark.filename}
                </span>
              </div>

              <h2 className="text-base font-bold text-slate-900">
                Benchmark Quality Assessment (Empirical Case Reference)
              </h2>

              <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                {currentBenchmark.description}
              </p>
            </div>
          </div>

          {/* Right: Key Summary Statistics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs text-center border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
            <div className="bg-slate-50 p-2.5 rounded border border-slate-100 min-w-[85px]">
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Demo Bugs</span>
              <span className="text-lg font-bold font-mono text-rose-600">
                {currentBenchmark.sonarqube.bugsCount}
              </span>
            </div>

            <div className="bg-slate-50 p-2.5 rounded border border-slate-100 min-w-[85px]">
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Demo Vulns</span>
              <span className="text-lg font-bold font-mono text-amber-600">
                {currentBenchmark.sonarqube.vulnerabilitiesCount}
              </span>
            </div>

            <div className="bg-slate-50 p-2.5 rounded border border-slate-100 min-w-[85px]">
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Demo Smells</span>
              <span className="text-lg font-bold font-mono text-slate-800">
                {currentBenchmark.sonarqube.codeSmellsCount}
              </span>
            </div>

            <div className="bg-slate-50 p-2.5 rounded border border-slate-100 min-w-[85px]">
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Demo Debt</span>
              <span className="text-sm font-bold font-mono text-slate-800 truncate block mt-0.5">
                {currentBenchmark.sonarqube.technicalDebt}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Filter and Search Navigation Bar */}
      <section className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md text-xs">
            <button
              onClick={() => setSourceFilter('ALL')}
              className={`px-3 py-1 rounded transition-colors font-medium ${
                sourceFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Demo Findings ({unifiedList.length})
            </button>
            <button
              onClick={() => setSourceFilter('SONARQUBE')}
              className={`px-3 py-1 rounded transition-colors font-medium flex items-center gap-1.5 ${
                sourceFilter === 'SONARQUBE' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              SonarQube AST ({sonarIssues.length})
            </button>
            <button
              onClick={() => setSourceFilter('LLM')}
              className={`px-3 py-1 rounded transition-colors font-medium flex items-center gap-1.5 ${
                sourceFilter === 'LLM' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              LLM Semantic ({llmFindings.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by title, rule ID..."
                className="pl-8 pr-3 py-1 text-xs border border-slate-300 rounded bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-48 sm:w-56"
              />
            </div>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical / Blocker</option>
              <option value="MAJOR">Major / High</option>
              <option value="MINOR">Minor / Low</option>
            </select>
          </div>
        </div>
      </section>

      {/* Issue Cards List */}
      <section className="space-y-3">
        {filteredIssues.map((issue) => {
          const isApplied = !!appliedPatches[issue.id];

          return (
            <div
              key={issue.id}
              className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs hover:border-slate-300 transition-all space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${getSeverityBadge(issue.severity)}`}>
                    {issue.severity}
                  </span>

                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    DEMO: {issue.source === 'SONARQUBE' ? 'SonarQube AST' : 'LLM Semantic'}
                  </span>

                  <span className="text-slate-300">·</span>

                  <span className="text-xs font-semibold text-slate-700">
                    {issue.type}
                  </span>

                  <span className="text-slate-300">·</span>

                  <span className="font-mono text-xs text-slate-500">
                    {issue.ruleOrCategory}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onSelectLine(issue.line)}
                    className="px-2.5 py-1 text-xs font-mono font-medium rounded bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                  >
                    Line {issue.line}{issue.endLine && issue.endLine !== issue.line ? `–${issue.endLine}` : ''}
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                  {issue.title}
                </h4>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {issue.description}
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded border border-slate-100 text-xs">
                <span className="font-semibold text-slate-800 block text-[11px] mb-0.5">
                  Benchmark Remediation Guidance:
                </span>
                <p className="text-slate-600 font-mono text-[11px] leading-relaxed">
                  {issue.remediation}
                </p>
              </div>

              {issue.patch && (
                <div className="bg-slate-900 text-slate-200 rounded-md overflow-hidden text-xs">
                  <div className="px-3 py-1.5 bg-slate-800 border-b border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-300">
                      <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Benchmark Ground Truth Patch: {issue.patch.diffSummary}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(issue.id, issue.patch!.proposedSnippet)}
                        className="px-2 py-0.5 text-[11px] bg-slate-700 hover:bg-slate-600 rounded text-slate-200 transition-colors"
                      >
                        {copiedPatchId === issue.id ? 'Copied' : 'Copy'}
                      </button>

                      {onApplyPatch && (
                        <button
                          onClick={() => handleApply(issue.id, issue.patch!.proposedSnippet)}
                          disabled={isApplied}
                          className={`px-2.5 py-0.5 text-[11px] font-semibold rounded transition-colors ${
                            isApplied
                              ? 'bg-emerald-600 text-white cursor-default'
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                          }`}
                        >
                          {isApplied ? 'Applied' : 'Apply Patch to Editor'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-3 font-mono text-[11px] space-y-1.5 overflow-x-auto">
                    <div className="text-rose-400 bg-rose-950/40 p-2 rounded whitespace-pre">
                      <span className="text-[10px] text-rose-300 font-bold block mb-0.5">Original (Defective):</span>
                      {issue.patch.originalSnippet}
                    </div>
                    <div className="text-emerald-400 bg-emerald-950/40 p-2 rounded whitespace-pre">
                      <span className="text-[10px] text-emerald-300 font-bold block mb-0.5">Benchmark Patch:</span>
                      {issue.patch.proposedSnippet}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
