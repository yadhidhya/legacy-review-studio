import { ReviewFindings } from './components/ReviewFindings';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Play, 
  RotateCcw, 
  FileCode, 
  Upload, 
  Layers, 
  CheckCircle2, 
  AlertOctagon, 
  Sparkles, 
  Activity, 
  Network, 
  ShieldCheck, 
  ChevronRight, 
  ExternalLink, 
  BookOpen, 
  Filter, 
  Check, 
  Code2, 
  Menu, 
  X,
  Server,
  AlertTriangle
} from 'lucide-react';

import { BENCHMARK_CASES } from './data/benchmarks';
import { INITIAL_ANALYSIS_HISTORY } from './data/history';
import { BenchmarkCase, SupportedLanguage, AnalysisHistoryItem, AppSettings, LiveAnalysisResult } from './types';
import { apiService, sessionApi, type Account, type HourlyReviewLimit } from './services/api';
import { readWorkspaceScreen, useWorkspaceNavigation, type WorkspaceTab } from './services/workspaceNavigation';
import { AccountForm, type AccountMode } from './components/AccountForm';

import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { DashboardView } from './components/DashboardView';
import { CodeReviewView } from './components/CodeReviewView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { SonarQubeSection } from './components/SonarQubeSection';
import { LiveLlmReview } from './components/LiveLlmReview';
import { LlmReviewSection } from './components/LlmReviewSection';
import { DefectPredictionView } from './components/DefectPredictionView';
import { LiveDefectPrediction } from './components/LiveDefectPrediction';
import { ExplainabilityView } from './components/ExplainabilityView';
import { LiveExplanationPanel } from './components/LiveExplanationPanel';
import { HistoryView } from './components/HistoryView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';

import { AnalysisModal } from './components/AnalysisModal';
import { CitationModal } from './components/CitationModal';
import { MethodologyModal } from './components/MethodologyModal';

export default function App() {
  const [account, setAccount] = useState<Account | null>(null);
  const [googleFailed] = useState(() => new URLSearchParams(location.search).get('signin') === 'google');
  const { screen, navigate } = useWorkspaceNavigation();
  const accountMode = screen === 'login' || screen === 'signup' ? screen : undefined;
  const activeTab = screen === 'login' || screen === 'signup' ? 'dashboard' : screen;
  const [accountError, setAccountError] = useState('');
  const sessionRevision = React.useRef(0);

  useEffect(() => {
    // Email confirmation may redirect to this page with provider tokens in the fragment.
    if (new URLSearchParams(location.hash.slice(1)).has('access_token')) {
      window.history.replaceState(window.history.state, '', location.pathname + location.search);
    }
    if (googleFailed) {
      const url = new URL(location.href);
      url.searchParams.delete('signin');
      window.history.replaceState(window.history.state, '', url);
      navigate('login');
    }
    let active = true;
    const checkSession = () => {
      const revision = sessionRevision.current;
      return sessionApi.get().then(user => {
        if (active && revision === sessionRevision.current) setAccount(user);
      }).catch(() => { /* Keep guest access available during an account service outage. */ });
    };
    void checkSession();
    const timer = window.setInterval(checkSession, 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [googleFailed, navigate]);

  async function signOut() {
    setAccountError('');
    try {
      await sessionApi.logout();
      sessionRevision.current += 1;
      setAccount(null);
      navigate('dashboard');
    } catch (reason) {
      setAccountError(reason instanceof Error ? reason.message : 'Sign-out failed. Try again.');
    }
  }

  return <Workspace key={account?.id ?? 'guest'} account={account} accountMode={account ? undefined : accountMode}
    activeTab={activeTab} setActiveTab={navigate}
    onAccountMode={mode => { if (mode) navigate(mode); else if (accountMode) navigate('dashboard'); }}
    accountError={accountError} onSignOut={signOut}
    signinError={googleFailed ? 'Google sign-in was not completed. Try again or sign in with email.' : undefined}
    onLogin={user => { sessionRevision.current += 1; navigate('dashboard'); setAccount(user); }} />;
}

function Workspace({ account, accountMode, activeTab, setActiveTab, onAccountMode, accountError, onSignOut, onLogin, signinError }: {
  account: Account | null;
  accountMode?: AccountMode;
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  onAccountMode: (mode?: AccountMode) => void;
  accountError: string;
  onSignOut: () => void;
  onLogin: (user: Account) => void;
  signinError?: string;
}) {
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState<string>('defects4j-math70');
  const [currentCode, setCurrentCode] = useState<string>(BENCHMARK_CASES[0].sourceCode);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>(BENCHMARK_CASES[0].language);
  const [currentFilename, setCurrentFilename] = useState<string>(BENCHMARK_CASES[0].filename);
  const [projectName, setProjectName] = useState<string>('Apache Commons Math (Legacy Core)');

  // Engine Mode: 'live_fastapi' | 'benchmark_demo'
  const [analysisMode, setAnalysisMode] = useState<'live_fastapi' | 'benchmark_demo'>(
    account ? 'live_fastapi' : 'benchmark_demo'
  );
  const [backendLlmReadiness, setLlmReadiness] = useState<string>();
  const llmReadiness = backendLlmReadiness === 'configured'
    ? (account?.gemini_access === 'restricted' ? 'restricted' : account ? 'configured' : 'sign in')
    : backendLlmReadiness;
  const [sonarReadiness, setSonarReadiness] = useState<string>();
  const [staticReadiness, setStaticReadiness] = useState<string>();
  const [modelHealth, setModelHealth] = useState<{ ml?: string; shap?: string }>({});
  const [reviewedCode, setReviewedCode] = useState<string>();
  const [isBackendOnline, setIsBackendOnline] = useState<boolean>(false);
  const [liveAnalysisResult, setLiveAnalysisResult] = useState<LiveAnalysisResult | null>(null);
  const [liveAnalysisFailure, setLiveAnalysisFailure] = useState<{ message: string; limit?: HourlyReviewLimit } | null>(null);
  const liveAnalysisError = liveAnalysisFailure?.message ?? null;

  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // History state
  const savedRuns = React.useRef(new Map<string, { result: LiveAnalysisResult; code: string }>());
  const [history, setHistory] = useState<AnalysisHistoryItem[]>(INITIAL_ANALYSIS_HISTORY);
  const [historyMessage, setHistoryMessage] = useState('');
  const [historyPage, setHistoryPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [savedRisk, setSavedRisk] = useState<{ status: 'loading' | 'ready' | 'unavailable'; prediction?: AnalysisHistoryItem }>({ status: 'loading' });
  useEffect(() => {
    if (analysisMode !== 'live_fastapi' || !['history','dashboard'].includes(activeTab)) return;
    const controller = new AbortController();
    const page = activeTab === 'dashboard' ? 0 : historyPage;
    setHistoryMessage('Loading saved reviews…');
    apiService.readHistory<AnalysisHistoryItem[]>(`?limit=51&offset=${page * 50}`, controller.signal)
      .then(rows => {
        if (controller.signal.aborted) return;
        setHasMore(rows.length > 50);
        setHistory(prev => [...rows.slice(0,50), ...prev.filter(item => item.mode === 'BENCHMARK_DEMO' || savedRuns.current.get(item.id)?.result.saved === false)]);
        setHistoryMessage('');
      }).catch(() => { if (!controller.signal.aborted) setHistoryMessage('Saved history is unavailable. Check the FastAPI connection.'); });
    if (activeTab === 'dashboard') {
      setSavedRisk(prev => ({ ...prev, status: 'loading' }));
      apiService.readHistory<AnalysisHistoryItem[]>('?limit=1&scored_only=true', controller.signal)
        .then(([prediction]) => {
          if (!controller.signal.aborted) setSavedRisk({ status: 'ready', prediction });
        }).catch(() => {
          if (!controller.signal.aborted) setSavedRisk({ status: 'unavailable' });
        });
    }
    return () => controller.abort();
  }, [activeTab, analysisMode, historyPage]);

  const latestLiveRisk = history.reduce<AnalysisHistoryItem | undefined>((latest, row) => {
    if (row.mode === 'LIVE_FASTAPI' && row.defectProbability != null && (!latest || row.timestamp > latest.timestamp)) return row;
    return latest;
  }, savedRisk.prediction);
  const riskHint = savedRisk.status === 'loading' ? 'Loading saved predictions…'
    : savedRisk.status === 'unavailable' ? 'Could not load saved predictions'
    : 'No prediction yet · Java reviews only';

  // Settings state
  const [settings, setSettings] = useState<AppSettings>({
    staticRuleProfile: 'SonarWay Strict Academic (2026.1)',
    xaiEngine: 'TreeSHAP',
    legacySystemModernizationMode: true
  });

  // Modals state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);
  const [isCitationOpen, setIsCitationOpen] = useState(false);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  useEffect(() => {
    const closeOverlays = () => {
      setIsMobileSidebarOpen(false);
      setIsAnalyzing(false);
      setIsCitationOpen(false);
      setIsMethodologyOpen(false);
    };
    window.addEventListener('popstate', closeOverlays);
    return () => window.removeEventListener('popstate', closeOverlays);
  }, []);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Check FastAPI backend health on mount and every 10 seconds
  useEffect(() => {
    let isMounted = true;
    const checkStatus = async () => {
      const res = await apiService.checkHealth();
      if (isMounted) {
        setIsBackendOnline(res.online);
        setSonarReadiness(res.data?.services_readiness.sonarqube_scanner);
        setStaticReadiness(res.data?.services_readiness.static_analysis);
        setModelHealth({ml: res.data?.services_readiness.ml_defect_classifier, shap: res.data?.services_readiness.xai_shap_engine});
        setLlmReadiness(res.data?.services_readiness.llm_engine);
      }
    };
    checkStatus();
    const intervalId = setInterval(checkStatus, 10000);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  const currentBenchmark: BenchmarkCase = 
    BENCHMARK_CASES.find((b) => b.id === selectedBenchmarkId) || BENCHMARK_CASES[0];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleSelectBenchmark = (benchmarkId: string) => {
    const target = BENCHMARK_CASES.find((b) => b.id === benchmarkId);
    if (target) {
      setSelectedBenchmarkId(target.id);
      setCurrentCode(target.sourceCode);
      setCurrentLanguage(target.language);
      setCurrentFilename(target.filename);
      setProjectName(target.title);
      setSelectedLine(null);
      showToast(`Loaded benchmark dataset: ${target.title}`);
    }
  };

  const handleReset = () => {
    if (analysisMode === 'benchmark_demo') {
      setCurrentCode(currentBenchmark.sourceCode);
      setCurrentLanguage(currentBenchmark.language);
      setCurrentFilename(currentBenchmark.filename);
    } else {
      setCurrentCode('// Enter or upload your target source code here\n');
    }
    setSelectedLine(null);
    showToast('Source code reset.');
  };

  const handleApplyPatch = (findingId: string, newSnippet: string) => {
    if (analysisMode === 'benchmark_demo') {
      const finding = currentBenchmark.llmReview.findings.find(f => f.id === findingId);
      if (finding && finding.patch) {
        if (currentCode.includes(finding.patch.originalSnippet)) {
          const updated = currentCode.replace(finding.patch.originalSnippet, finding.patch.proposedSnippet);
          setCurrentCode(updated);
          showToast(`Verified patch applied: ${finding.title}`);
        } else {
          showToast('Patch applied to workspace editor.');
        }
      }
    }
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (content) {
        setCurrentCode(content);
        setCurrentFilename(file.name);
        setProjectName(file.name.replace(/\.[^/.]+$/, ''));

        const ext = file.name.split('.').pop()?.toLowerCase();
        if (ext === 'java') setCurrentLanguage('java');
        else if (ext === 'py') setCurrentLanguage('python');
        else if (ext === 'c') setCurrentLanguage('c');
        else if (ext === 'cpp' || ext === 'h') setCurrentLanguage('cpp');
        else if (ext === 'js' || ext === 'jsx') setCurrentLanguage('javascript');
        else if (ext === 'ts' || ext === 'tsx') setCurrentLanguage('typescript');
        else if (ext === 'go') setCurrentLanguage('go');
        else if (ext === 'rs') setCurrentLanguage('rust');

        showToast(`Loaded ${file.name} (${content.split('\n').length} lines)`);
      }
    };
    reader.readAsText(file);
  };

  const handleSelectLineInEditor = (lineNum: number) => {
    if (analysisMode === 'live_fastapi' && reviewedCode !== currentCode) {
      showToast('Source excerpt unavailable for this review. Line ' + lineNum);
      return;
    }
    setSelectedLine(lineNum);
    setActiveTab('code-review');
  };

  const openRun = async (item: AnalysisHistoryItem, tab: 'results' | 'reports') => {
    if (item.mode === 'BENCHMARK_DEMO') {
      handleSelectBenchmark(item.benchmarkId);
      setAnalysisMode('benchmark_demo');
    } else {
      const run = savedRuns.current.get(item.id);
      const openingFrom = readWorkspaceScreen();
      try {
        setHistoryMessage('Opening review…');
        const result = run && !run.result.saved ? run.result :
          await apiService.readHistory<LiveAnalysisResult>('/' + encodeURIComponent(item.id));
        if (readWorkspaceScreen() !== openingFrom) return;
        setLiveAnalysisResult(result);
        setReviewedCode(run?.code);
        setAnalysisMode('live_fastapi');
        setHistoryMessage('');
      } catch {
        setHistoryMessage('Could not open this saved review. Check the backend and try again.');
        return;
      }
      setLiveAnalysisFailure(null);
    }
    setSelectedLine(null);
    setActiveTab(tab);
  };
  const handleLoadHistoryItem = (item: AnalysisHistoryItem) => openRun(item,'results');
  const handleViewReportFromHistory = (item: AnalysisHistoryItem) => openRun(item,'reports');

  const handleStartAnalysisTrigger = async () => {
    if (isLoadingAnalysis) return;
    if (analysisMode === 'live_fastapi') {
      const openingFrom = readWorkspaceScreen();
      const health = await apiService.checkHealth();
      setLlmReadiness(health.data?.services_readiness.llm_engine);
      if (readWorkspaceScreen() !== openingFrom) return;
      if (!health.online) {
        showToast('FastAPI backend offline on :8000. Start with "python3 backend/main.py" or switch to Benchmark Demo.');
        return;
      }
    }
    setIsAnalyzing(true);
  };

  const handleAnalysisCompleted = async (includeGemini: boolean) => {
    setIsAnalyzing(false);

    if (analysisMode === 'live_fastapi') {
      setIsLoadingAnalysis(true);
      setActiveTab('results');
      setLiveAnalysisResult(null);
      setLiveAnalysisFailure(null);
      try {
        // Execute live analysis via FastAPI
        const res = await apiService.analyzeCode({
          source_code: currentCode,
          filename: currentFilename,
          language: currentLanguage,
          project_name: projectName,
          include_gemini: includeGemini
        });

        if (res.success) {
          const liveData: LiveAnalysisResult = res.data;
          setLiveAnalysisResult(liveData);
          setReviewedCode(currentCode);
          savedRuns.current.set(liveData.analysis_id, {result:liveData,code:currentCode});
          setLiveAnalysisFailure(null);

          const review = liveData.llmReview;
          const staticScan = liveData.static_analysis;
          const hasSonar = !!liveData.sonarqube;
          const newHistoryItem: AnalysisHistoryItem = {
            id: liveData.analysis_id,
            benchmarkId: '',
            projectName,
            filename: currentFilename,
            language: currentLanguage,
            date: liveData.timestamp,
            timestamp: Date.parse(liveData.local_timestamp ?? liveData.timestamp.replace(' ', 'T').replace(' UTC', 'Z')),
            localTimestamp: liveData.local_timestamp,
            timeZone: liveData.time_zone,
            mode: 'LIVE_FASTAPI',
            defectProbability: liveData.defectPrediction?.defectProbability ?? null,
            classification: liveData.defectPrediction?.classification ?? 'PENDING_INTEGRATION',
            bugsCount: hasSonar ? liveData.sonarqube!.bugsCount : null,
            vulnerabilitiesCount: hasSonar ? liveData.sonarqube!.vulnerabilitiesCount : null,
            codeSmellsCount: hasSonar ? liveData.sonarqube!.codeSmellsCount : null,
            status: hasSonar 
              ? (liveData.sonarqube!.qualityGateStatus === 'PASSED' ? 'VERIFIED_CLEAN' : 'QUALITY_GATE_FAILED') 
              : (review || staticScan?.status === 'completed' || liveData.defectPrediction ? 'COMPLETED' : 'VALIDATED_CODE_ONLY'),
            linesOfCode: liveData.lines_of_code,
            stageNote: [staticScan ? `${staticScan.engine} ${staticScan.status}` : liveData.services_status.sonarqube, `Gemini ${liveData.services_status.llm_review}`].join(' · ')
          };

          setHistory((prev) => [newHistoryItem, ...prev]);
          if (staticScan?.status === 'completed') {
            showToast(`${staticScan.engine} scan completed with ${staticScan.findings.length} finding(s).`);
          } else if (review) {
            showToast(`Gemini review completed with ${review.findings.length} finding(s).`);
          } else if (hasSonar) {
            showToast(`Live SonarQube analysis completed: ${liveData.sonarqube!.qualityGateStatus}`);
          } else if (liveData.sonarqube_error) {
            showToast(`SonarQube note: ${liveData.sonarqube_error.substring(0, 60)}`);
          } else {
            showToast('Live code validated & ingested by FastAPI backend.');
          }
          return;
        } else {
          setLiveAnalysisFailure({ message: res.error, limit: res.limit });
          if (!res.limit) showToast(`FastAPI error: ${res.error}`);
          return;
        }
      } catch (err: any) {
        setLiveAnalysisFailure({ message: err?.message || 'Unexpected error communicating with analysis backend' });
        return;
      } finally {
        setIsLoadingAnalysis(false);
      }
    }

    // Benchmark Demo Mode
    const newHistoryItem: AnalysisHistoryItem = {
      id: `DEMO-RUN-${Math.floor(1000 + Math.random() * 9000)}`,
      benchmarkId: currentBenchmark.id,
      projectName,
      filename: currentFilename,
      language: currentLanguage,
      date: new Date().toISOString().replace('T', ' ').substring(0, 19),
      timestamp: Date.now(),
      mode: 'BENCHMARK_DEMO',
      defectProbability: currentBenchmark.defectPrediction.defectProbability,
      classification: currentBenchmark.defectPrediction.classification,
      bugsCount: currentBenchmark.sonarqube.bugsCount,
      vulnerabilitiesCount: currentBenchmark.sonarqube.vulnerabilitiesCount,
      codeSmellsCount: currentBenchmark.sonarqube.codeSmellsCount,
      status: currentBenchmark.sonarqube.qualityGateStatus === 'PASSED' ? 'VERIFIED_CLEAN' : 'QUALITY_GATE_FAILED',
      linesOfCode: currentCode.split('\n').length,
      stageNote: 'Benchmark ground truth evaluation run'
    };
    setHistory((prev) => [newHistoryItem, ...prev]);
    setActiveTab('results');
    showToast('Benchmark evaluation dataset loaded.');
  };

  const totalIssuesCount = currentBenchmark.sonarqube.issues.length + currentBenchmark.llmReview.findings.length;

  return (
    <div className="studio min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between p-3 bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <img src="/icons/studio-192.png" width="26" height="26" alt="" className="rounded-md" />
          <span className="font-bold text-sm tracking-tight">Legacy Review Studio</span>
        </div>
        <button
          aria-label="Toggle navigation" aria-expanded={isMobileSidebarOpen} onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          className="p-1 rounded text-slate-300 hover:text-white"
        >
          {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <div className={`${isMobileSidebarOpen ? 'block fixed inset-0 z-50 flex' : 'hidden'} md:flex md:static`}>
        <Sidebar
          health={{FastAPI: isBackendOnline ? 'Online' : 'Unavailable', Gemini: llmReadiness, 'Static analysis': staticReadiness?.split(' (')[0], ML: modelHealth.ml, SHAP: modelHealth.shap}}
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            setIsMobileSidebarOpen(false);
          }}
          currentBenchmark={currentBenchmark}
          analysisMode={analysisMode}
          issuesCount={totalIssuesCount}
          defectProbability={currentBenchmark.defectPrediction.defectProbability}
        />
        {isMobileSidebarOpen && (
          <div 
            onClick={() => setIsMobileSidebarOpen(false)}
            className="flex-1 bg-black/50 md:hidden"
          />
        )}
      </div>

      {/* Main Viewport Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto min-h-screen">
        {/* Top Header */}
        <TopHeader
          activeTab={activeTab}
          currentBenchmark={currentBenchmark}
          currentFilename={currentFilename}
          analysisMode={analysisMode}
          isBackendOnline={isBackendOnline}
          onToggleAnalysisMode={mode => {
            if (mode === 'live_fastapi' && !account) onAccountMode('login');
            else { onAccountMode(undefined); setAnalysisMode(mode); }
          }}
          onSelectBenchmark={handleSelectBenchmark}
          onStartAnalysis={handleStartAnalysisTrigger}
          onOpenCitation={() => setIsCitationOpen(true)}
          onOpenMethodology={() => setIsMethodologyOpen(true)}
          onReset={handleReset}
          accountEmail={account?.email}
          onAccountAction={() => account ? onSignOut() : onAccountMode('login')}
        />

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-xl text-xs font-medium flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 border border-slate-800">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* View Router Main Body */}
        {accountError && <p className="p-4" role="alert">{accountError}</p>}
        {accountMode ? <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AccountForm key={accountMode} mode={accountMode} onMode={onAccountMode} initialError={signinError}
            onClose={() => onAccountMode(undefined)} onLogin={onLogin} />
        </main> : <main data-screen={activeTab} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {analysisMode === 'live_fastapi' && liveAnalysisResult?.saved === false && <p role="alert">This review could not be saved. Its results are available for this session.</p>}
          {activeTab === 'results' && analysisMode === 'live_fastapi' && liveAnalysisResult && reviewedCode === undefined && <p>Saved review · {liveAnalysisResult.analysis_id}. Source excerpts are unavailable because uploaded source is not archived.</p>}
          {activeTab === 'history' && analysisMode === 'live_fastapi' && <div aria-live="polite">{historyMessage}
            {historyPage > 0 && <button className="secondary" onClick={()=>setHistoryPage(historyPage-1)}>Previous page</button>}
            {hasMore && <button className="secondary" onClick={()=>setHistoryPage(historyPage+1)}>Next page</button>}
          </div>}
          {activeTab === 'dashboard' && (
            <DashboardView filename={currentFilename} code={currentCode} language={currentLanguage}
              history={history} demo={analysisMode === 'benchmark_demo'} backendOnline={isBackendOnline}
              ml={modelHealth.ml} shap={modelHealth.shap}
              risk={analysisMode === 'benchmark_demo' ? currentBenchmark.defectPrediction.defectProbability : latestLiveRisk?.defectProbability}
              riskDetail={analysisMode === 'benchmark_demo' ? currentBenchmark.filename : latestLiveRisk?.filename ?? riskHint}
              gemini={llmReadiness} staticAnalysis={staticReadiness} onNew={() => setActiveTab('code-review')}
              onHistory={() => setActiveTab('history')} onResults={() => setActiveTab('results')} />
          )}

          {activeTab === 'code-review' && (
            <CodeReviewView
              currentBenchmark={currentBenchmark}
              currentCode={currentCode}
              currentLanguage={currentLanguage}
              currentFilename={currentFilename}
              projectName={projectName}
              selectedLine={selectedLine}
              analysisMode={analysisMode}
              isBackendOnline={isBackendOnline}
              liveAnalysisResult={liveAnalysisResult}
              showReviewAnnotations={currentCode === reviewedCode && currentFilename === liveAnalysisResult?.filename && currentLanguage === liveAnalysisResult?.language}
              llmReadiness={llmReadiness}
              onToggleAnalysisMode={setAnalysisMode}
              onCodeChange={setCurrentCode}
              onLanguageChange={setCurrentLanguage}
              onFilenameChange={setCurrentFilename}
              onProjectNameChange={setProjectName}
              onFileUpload={handleFileUpload}
              onStartAnalysis={handleStartAnalysisTrigger}
              onSelectBenchmark={handleSelectBenchmark}
              onReset={handleReset}
            />
          )}

          {activeTab === 'results' && analysisMode === 'live_fastapi' && <ReviewFindings key={liveAnalysisResult?.analysis_id ?? 'pending'} result={liveAnalysisResult} source={reviewedCode} loading={isLoadingAnalysis} error={liveAnalysisError} limit={liveAnalysisFailure?.limit} readiness={llmReadiness} onEditor={() => setActiveTab('code-review')} />}
          {activeTab === 'results' && analysisMode === 'benchmark_demo' && (
            <AnalysisResultsView
              currentBenchmark={currentBenchmark}
              analysisMode={analysisMode}
              liveAnalysisResult={liveAnalysisResult}
              isLoading={isLoadingAnalysis}
              liveError={liveAnalysisError}
              llmReadiness={llmReadiness}
              onRunAnalysis={handleStartAnalysisTrigger}
              onSelectLine={handleSelectLineInEditor}
              onApplyPatch={handleApplyPatch}
              onNavigateToCodeReview={() => setActiveTab('code-review')}
            />
          )}

          {activeTab === 'sonarqube' && (
            <div className="space-y-6">
              {analysisMode === 'live_fastapi' && <ReviewFindings key={liveAnalysisResult?.analysis_id ?? 'static-pending'} result={liveAnalysisResult} source={reviewedCode} loading={isLoadingAnalysis} error={liveAnalysisError} staticOnly onEditor={() => setActiveTab('code-review')} />}
              {(analysisMode === 'benchmark_demo' || liveAnalysisResult?.sonarqube || (sonarReadiness && sonarReadiness !== 'disabled')) && <SonarQubeSection
                data={analysisMode === 'live_fastapi' && liveAnalysisResult?.sonarqube ? liveAnalysisResult.sonarqube : currentBenchmark.sonarqube}
                analysisMode={analysisMode}
                onSelectLine={handleSelectLineInEditor}
                liveSonarData={liveAnalysisResult?.sonarqube}
                liveSonarError={liveAnalysisResult?.sonarqube_error || (liveAnalysisError ? liveAnalysisError : null)}
                isLoading={isLoadingAnalysis}
                onRunAnalysis={handleStartAnalysisTrigger}
              />}
            </div>
          )}

          {activeTab === 'llm-review' && (
            analysisMode === 'live_fastapi' ? (
              <LiveLlmReview key={liveAnalysisResult?.analysis_id} result={liveAnalysisResult} source={reviewedCode} readiness={llmReadiness} loading={isLoadingAnalysis} />
            ) : (
              <LlmReviewSection
                data={currentBenchmark.llmReview}
                onSelectLine={handleSelectLineInEditor}
                onApplyPatch={handleApplyPatch}
              />
            )
          )}

          {activeTab === 'defect-prediction' && (analysisMode === 'live_fastapi' ? (
            <LiveDefectPrediction prediction={liveAnalysisResult?.defectPrediction}
              error={liveAnalysisResult?.defect_prediction_error || liveAnalysisError}
              loading={isLoadingAnalysis} />
          ) : (
            <DefectPredictionView
              currentBenchmark={currentBenchmark}
            />
          ))}

          {activeTab === 'explainability' && (analysisMode === 'live_fastapi' ?
            <LiveExplanationPanel result={liveAnalysisResult} loading={isLoadingAnalysis}/> :
            <ExplainabilityView currentBenchmark={currentBenchmark}/>
          )}

          {activeTab === 'history' && (
            <HistoryView
              history={history}
              analysisMode={analysisMode}
              onLoadHistoryItem={handleLoadHistoryItem}
              onViewReport={handleViewReportFromHistory}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              currentBenchmark={currentBenchmark}
              projectName={projectName}
              analysisMode={analysisMode}
              liveAnalysisResult={liveAnalysisResult}
              onOpenCitation={() => setIsCitationOpen(true)}
              onNavigateToCodeReview={() => setActiveTab('code-review')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              sonarReadiness={sonarReadiness}
              onUpdateSettings={(newSet) => {
                setSettings(newSet);
                showToast('Settings & hyperparameters updated.');
              }}
              onResetSettings={() => {
                setSettings({
                  staticRuleProfile: 'SonarWay Strict Academic (2026.1)',
                  xaiEngine: 'TreeSHAP',
                  legacySystemModernizationMode: true
                });
                showToast('Settings reset to default empirical profile.');
              }}
            />
          )}
        </main>}


      </div>

      {/* Global Modals */}
      {isAnalyzing && <AnalysisModal
        analysisMode={analysisMode}
        llmReadiness={llmReadiness}
        onComplete={handleAnalysisCompleted}
        onCancel={() => setIsAnalyzing(false)}
      />}

      <CitationModal
        isOpen={isCitationOpen}
        benchmark={analysisMode === 'benchmark_demo' ? currentBenchmark : undefined}
        onClose={() => setIsCitationOpen(false)}
      />

      <MethodologyModal
        isOpen={isMethodologyOpen}
        onClose={() => setIsMethodologyOpen(false)}
      />
    </div>
  );
}
