import React, { useState, useEffect } from 'react';
import { 
  AlertOctagon, 
  AlertTriangle, 
  Bug, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  Search, 
  ExternalLink, 
  Filter, 
  ArrowUpRight,
  FlaskConical,
  Server,
  Layers,
  CircleDot,
  Activity,
  Check,
  RefreshCw,
  Terminal,
  FileCode2,
  Cpu,
  Loader2,
  Play
} from 'lucide-react';
import { SonarQubeResult, SonarSeverity, SonarIssueType, SonarQubeStatus } from '../types';
import { apiService } from '../services/api';

interface SonarQubeSectionProps {
  data: SonarQubeResult;
  analysisMode?: 'live_fastapi' | 'benchmark_demo';
  onSelectLine: (line: number) => void;
  liveSonarData?: SonarQubeResult | null;
  liveSonarError?: string | null;
  isLoading?: boolean;
  onRunAnalysis?: () => void;
}

export const SonarQubeSection: React.FC<SonarQubeSectionProps> = ({
  data,
  analysisMode = 'live_fastapi',
  onSelectLine,
  liveSonarData,
  liveSonarError,
  isLoading = false,
  onRunAnalysis
}) => {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Real-time server connectivity state
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [serverStatus, setServerStatus] = useState<SonarQubeStatus | null>(null);

  // Check SonarQube status on mount in live mode
  useEffect(() => {
    if (analysisMode === 'live_fastapi') {
      checkSonarStatus();
    }
  }, [analysisMode]);

  const checkSonarStatus = async () => {
    setIsCheckingStatus(true);
    const res = await apiService.getSonarQubeStatus();
    if (res.success && res.data) {
      setServerStatus(res.data);
    } else {
      setServerStatus({
        server_url: 'http://localhost:9000',
        is_online: false,
        server_version: null,
        auth_configured: false,
        scanner_detected: false,
        scanner_type: null,
        status_message: res.error || 'Could not contact FastAPI /api/sonarqube/status endpoint.'
      });
    }
    setIsCheckingStatus(false);
  };

  // Determine active data in Live mode
  const activeLiveData = liveSonarData || (data && (data.projectKey || data.serverUrl) ? data : null);

  // ==========================================
  // LIVE FASTAPI MODE
  // ==========================================
  if (analysisMode === 'live_fastapi') {
    // 1. LOADING STATE: Analysis is currently running
    if (isLoading) {
      return (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-8 shadow-2xs text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-bold text-slate-900">
                Running SonarQube Static Analysis...
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Ingesting source code, executing SonarScanner, awaiting Compute Engine task, and querying SonarQube Web API at http://localhost:9000.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 rounded text-xs font-mono text-slate-600">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <span>Pipeline Stage: SonarScanner CLI Execution</span>
            </div>
          </section>
        </div>
      );
    }

    // 2. SUCCESSFUL ANALYSIS: Display REAL results returned by backend
    if (activeLiveData) {
      const liveIssues = activeLiveData.issues || [];
      const filteredLiveIssues = liveIssues.filter((issue) => {
        if (severityFilter !== 'ALL' && issue.severity !== severityFilter) return false;
        if (typeFilter !== 'ALL' && issue.type !== typeFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchText = `${issue.ruleId} ${issue.title} ${issue.description} ${issue.cwe || ''}`.toLowerCase();
          if (!matchText.includes(q)) return false;
        }
        return true;
      });

      const qgStatus = activeLiveData.qualityGateStatus;
      const qgColor = 
        qgStatus === 'PASSED' 
          ? 'bg-emerald-50 text-emerald-800 border-emerald-300' 
          : qgStatus === 'WARNING' 
            ? 'bg-amber-50 text-amber-800 border-amber-300' 
            : 'bg-rose-50 text-rose-800 border-rose-300';

      return (
        <div className="space-y-6">
          {/* Real Live SonarQube Subsystem Banner with discrete implementation tag */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    IMPLEMENTED
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    Host: {activeLiveData.serverUrl || 'http://localhost:9000'}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  SONARQUBE STATIC ANALYSIS RESULTS
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                {activeLiveData.dashboardUrl && (
                  <a
                    href={activeLiveData.dashboardUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
                  >
                    <span>SonarQube Dashboard</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold border ${qgColor}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Quality Gate: {qgStatus}</span>
                </span>
              </div>
            </div>

            {/* Live Run Metadata */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-600 bg-slate-50 p-3 rounded border border-slate-100">
              <div>
                <span className="text-slate-400">Project Key: </span>
                <span className="font-bold text-slate-800">{activeLiveData.projectKey || 'Auto-generated'}</span>
              </div>
              {activeLiveData.executionTimeSeconds && (
                <div>
                  <span className="text-slate-400">Execution Latency: </span>
                  <span className="font-bold text-slate-800">{activeLiveData.executionTimeSeconds}s</span>
                </div>
              )}
              <div>
                <span className="text-slate-400">Data Source: </span>
                <span className="font-bold text-emerald-700">Real SonarQube Web API</span>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs text-center pt-1">
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Bugs</span>
                <span className="text-xl font-bold font-mono text-rose-600">{activeLiveData.bugsCount}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Vulnerabilities</span>
                <span className="text-xl font-bold font-mono text-amber-600">{activeLiveData.vulnerabilitiesCount}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Code Smells</span>
                <span className="text-xl font-bold font-mono text-slate-800">{activeLiveData.codeSmellsCount}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Hotspots</span>
                <span className="text-xl font-bold font-mono text-indigo-600">{activeLiveData.securityHotspotsCount}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Tech Debt</span>
                <span className="text-base font-bold font-mono text-slate-800 mt-1 block">{activeLiveData.technicalDebt}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Debt Ratio</span>
                <span className="text-base font-bold font-mono text-slate-800 mt-1 block">{activeLiveData.debtRatio}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Cyclomatic</span>
                <span className="text-base font-bold font-mono text-slate-800 mt-1 block">{activeLiveData.cyclomaticComplexity ?? 'Unavailable'}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-[10px] text-slate-500 block uppercase font-mono">Cognitive</span>
                <span className="text-base font-bold font-mono text-slate-800 mt-1 block">{activeLiveData.cognitiveComplexity}</span>
              </div>
            </div>

            {/* Ratings Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs">
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100 flex items-center justify-between">
                <span className="text-slate-600">Reliability Rating</span>
                <span className="font-mono font-bold text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {activeLiveData.reliabilityRating}
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100 flex items-center justify-between">
                <span className="text-slate-600">Security Rating</span>
                <span className="font-mono font-bold text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {activeLiveData.securityRating}
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100 flex items-center justify-between">
                <span className="text-slate-600">Maintainability Rating</span>
                <span className="font-mono font-bold text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {activeLiveData.maintainabilityRating}
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100 flex items-center justify-between">
                <span className="text-slate-600">Security Review Rating</span>
                <span className="font-mono font-bold text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {activeLiveData.securityReviewRating}
                </span>
              </div>
            </div>
          </div>

          {/* Issue Filters & Search */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between text-xs">
              <div className="flex items-center gap-2 flex-1">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search rule ID, title, or description..."
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded bg-white text-xs font-mono text-slate-700"
                >
                  <option value="ALL">All Severities</option>
                  <option value="BLOCKER">BLOCKER</option>
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="MAJOR">MAJOR</option>
                  <option value="MINOR">MINOR</option>
                  <option value="INFO">INFO</option>
                </select>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded bg-white text-xs font-mono text-slate-700"
                >
                  <option value="ALL">All Types</option>
                  <option value="BUG">BUG</option>
                  <option value="VULNERABILITY">VULNERABILITY</option>
                  <option value="CODE_SMELL">CODE_SMELL</option>
                  <option value="SECURITY_HOTSPOT">SECURITY_HOTSPOT</option>
                </select>
              </div>
            </div>

            {/* Real SonarQube Issues List */}
            {filteredLiveIssues.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-500">
                {liveIssues.length === 0 ? (
                  <div>
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                    <span className="font-bold text-slate-800 text-sm block">Clean Static Analysis Run</span>
                    <p className="mt-1">SonarQube detected 0 issues matching Quality Gate rules for this source file.</p>
                  </div>
                ) : (
                  <span>No SonarQube issues match the current filter criteria.</span>
                )}
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                {filteredLiveIssues.map((issue) => (
                  <div key={issue.id} className="p-4 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors space-y-2 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-mono font-bold px-2 py-0.5 rounded text-[10px] border ${
                          issue.severity === 'BLOCKER' || issue.severity === 'CRITICAL'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : issue.severity === 'MAJOR'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          {issue.severity}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          {issue.ruleId}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 uppercase">
                          {issue.type}
                        </span>
                        {issue.cwe && (
                          <span className="text-[10px] font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                            {issue.cwe}
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => onSelectLine(issue.line)}
                        className="font-mono text-xs text-indigo-600 hover:text-indigo-800 font-bold self-start sm:self-center"
                      >
                        Line {issue.line}
                      </button>
                    </div>

                    <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                      {issue.title}
                    </h4>

                    {issue.description && issue.description !== issue.title && (
                      <p className="text-slate-600 leading-relaxed text-xs">
                        {issue.description}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 border-t border-slate-50">
                      <span>Remediation Effort: <strong className="font-mono text-slate-700">{issue.effort}</strong></span>
                      <span className="italic text-slate-600">{issue.remediationNote}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 3. ERROR STATE: If live run produced an error
    if (liveSonarError) {
      return (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  IMPLEMENTED
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  SonarQube Static Analysis Error
                </h2>
              </div>
              <span className="text-xs font-mono text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                EXECUTION FAILED
              </span>
            </div>

            <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>SonarQube Engine Diagnostic Message:</span>
              </div>
              <p className="font-mono text-[11px] bg-white/80 p-3 rounded border border-rose-200 break-words leading-relaxed">
                {liveSonarError}
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              {onRunAnalysis && (
                <button
                  onClick={onRunAnalysis}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-medium transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Retry Live Analysis</span>
                </button>
              )}
              <button
                onClick={checkSonarStatus}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Test Connection (:9000)</span>
              </button>
            </div>
          </section>
        </div>
      );
    }

    // 4. NO LIVE ANALYSIS RUN YET: Ready state (Module IS implemented, awaiting run)
    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  IMPLEMENTED
                </span>
                <span className="text-xs font-mono text-slate-500">
                  Target: http://localhost:9000
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                SONARQUBE STATIC ANALYSIS
              </h2>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={checkSonarStatus}
                disabled={isCheckingStatus}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                <span>{isCheckingStatus ? 'Checking...' : 'Check Server'}</span>
              </button>

              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold border ${
                serverStatus?.is_online 
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {serverStatus?.is_online ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Clock className="w-3.5 h-3.5" />}
                <span>
                  {serverStatus?.is_online ? 'Server: ONLINE (:9000)' : 'Server: OFFLINE (:9000)'}
                </span>
              </span>
            </div>
          </div>

          {/* Explicit Ready State Message as required by item 3 */}
          <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-bold text-slate-900">
                SonarQube Static Analysis is implemented. Run Live Analysis to generate results.
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                The FastAPI backend will create a temporary analysis project, run SonarScanner, poll Compute Engine processing, and retrieve real Quality Gate metrics and issues from the local SonarQube server.
              </p>
            </div>
            {onRunAnalysis && (
              <div className="pt-2">
                <button
                  onClick={onRunAnalysis}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold shadow-xs transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run Live Analysis</span>
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  // ==========================================
  // BENCHMARK DEMO MODE: Kept completely separate
  // ==========================================
  const filteredIssues = data.issues.filter((issue) => {
    if (severityFilter !== 'ALL' && issue.severity !== severityFilter) return false;
    if (typeFilter !== 'ALL' && issue.type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchText = `${issue.ruleId} ${issue.title} ${issue.description} ${issue.cwe || ''}`.toLowerCase();
      if (!matchText.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Benchmark Demo Notice Banner */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-4 flex items-center gap-2.5 text-xs text-amber-950">
        <FlaskConical className="w-5 h-5 text-amber-600 shrink-0" />
        <div>
          <span className="font-bold">BENCHMARK / DEMONSTRATION DATA (SonarWay Ground Truth Reference)</span>
          <p className="text-[11px] text-slate-600 mt-0.5">
            The rules and static metrics below represent the baseline reference findings for this benchmark case study.
          </p>
        </div>
      </div>

      {/* Benchmark Quality Gate Card */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <span className="text-[10px] font-mono uppercase font-bold text-slate-500">Benchmark Reference Profile</span>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              Quality Gate: {data.qualityGateStatus}
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500">
            Rules Profile: SonarWay Strict Academic (2026.1)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-center">
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[10px] text-slate-400 block uppercase font-mono">Demo Bugs</span>
            <span className="text-xl font-bold font-mono text-rose-600">{data.bugsCount}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[10px] text-slate-400 block uppercase font-mono">Demo Vulns</span>
            <span className="text-xl font-bold font-mono text-amber-600">{data.vulnerabilitiesCount}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[10px] text-slate-400 block uppercase font-mono">Demo Smells</span>
            <span className="text-xl font-bold font-mono text-slate-800">{data.codeSmellsCount}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[10px] text-slate-400 block uppercase font-mono">Demo Debt</span>
            <span className="text-base font-bold font-mono text-slate-800 mt-1 block">{data.technicalDebt}</span>
          </div>
        </div>
      </div>

      {/* Benchmark Issues List */}
      <div className="space-y-3">
        {filteredIssues.map((issue) => (
          <div key={issue.id} className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="font-mono font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 text-[10px]">
                {issue.severity} · Demo Rule: {issue.ruleId}
              </span>
              <button
                onClick={() => onSelectLine(issue.line)}
                className="font-mono text-indigo-600 hover:text-indigo-800 font-semibold"
              >
                Line {issue.line}
              </button>
            </div>
            <h4 className="font-bold text-slate-900">{issue.title}</h4>
            <p className="text-slate-600 leading-relaxed">{issue.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
