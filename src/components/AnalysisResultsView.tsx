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
import { LiveLlmReview } from './LiveLlmReview';
import { SonarQubeSection } from './SonarQubeSection';

interface AnalysisResultsViewProps {
  currentBenchmark: BenchmarkCase;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  liveAnalysisResult: LiveAnalysisResult | null;
  onSelectLine: (line: number) => void;
  onApplyPatch?: (findingId: string, snippet: string) => void;
  onNavigateToCodeReview: () => void;
  isLoading?: boolean;
  llmReadiness?: string;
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
  llmReadiness,
  liveError,
  onRunAnalysis
}) => {
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'SONARQUBE' | 'LLM' | 'COMBINED'>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedPatchId, setCopiedPatchId] = useState<string | null>(null);
  const [appliedPatches, setAppliedPatches] = useState<Record<string, boolean>>({});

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
