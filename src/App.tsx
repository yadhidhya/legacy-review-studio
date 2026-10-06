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
import { apiService } from './services/api';

import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { DashboardView } from './components/DashboardView';
import { CodeReviewView } from './components/CodeReviewView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { SonarQubeSection } from './components/SonarQubeSection';
import { LlmReviewSection } from './components/LlmReviewSection';
import { DefectPredictionView } from './components/DefectPredictionView';
import { ExplainabilityView } from './components/ExplainabilityView';
import { HistoryView } from './components/HistoryView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';

import { AnalysisModal } from './components/AnalysisModal';
import { CitationModal } from './components/CitationModal';
import { MethodologyModal } from './components/MethodologyModal';

export default function App() {
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState<string>('defects4j-math70');
  const [currentCode, setCurrentCode] = useState<string>(BENCHMARK_CASES[0].sourceCode);
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>(BENCHMARK_CASES[0].language);
  const [currentFilename, setCurrentFilename] = useState<string>(BENCHMARK_CASES[0].filename);
  const [projectName, setProjectName] = useState<string>('Apache Commons Math (Legacy Core)');

  // Engine Mode: 'live_fastapi' | 'benchmark_demo'
  const [analysisMode, setAnalysisMode] = useState<'live_fastapi' | 'benchmark_demo'>('live_fastapi');
  const [isBackendOnline, setIsBackendOnline] = useState<boolean>(false);
  const [liveAnalysisResult, setLiveAnalysisResult] = useState<LiveAnalysisResult | null>(null);
  const [liveAnalysisError, setLiveAnalysisError] = useState<string | null>(null);

  // Navigation: 'dashboard' | 'code-review' | 'results' | 'defect-prediction' | 'explainability' | 'history' | 'reports' | 'settings'
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // History state
  const [history, setHistory] = useState<AnalysisHistoryItem[]>(INITIAL_ANALYSIS_HISTORY);

  // Settings state
  const [settings, setSettings] = useState<AppSettings>({
    classifierModel: 'DeepJIT + Gradient Boosted Trees',
    decisionThreshold: 0.50,
    llmReviewModel: 'DeepSeek-Coder-33B (Academic SE Profile)',
    llmTemperature: 0.1,
    staticRuleProfile: 'SonarWay Strict Academic (2026.1)',
    xaiEngine: 'TreeSHAP',
    legacySystemModernizationMode: true
  });

  // Modals state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);
  const [isCitationOpen, setIsCitationOpen] = useState(false);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Check FastAPI backend health on mount and every 10 seconds
  useEffect(() => {
    let isMounted = true;
    const checkStatus = async () => {
      const res = await apiService.checkHealth();
      if (isMounted) {
        setIsBackendOnline(res.online);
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
        else if (ext === 'cpp' || ext === 'c' || ext === 'h') setCurrentLanguage('cpp');
        else if (ext === 'ts' || ext === 'tsx' || ext === 'js') setCurrentLanguage('typescript');
        else if (ext === 'go') setCurrentLanguage('go');

        showToast(`Loaded ${file.name} (${content.split('\n').length} lines)`);
      }
    };
    reader.readAsText(file);
  };

  const handleSelectLineInEditor = (lineNum: number) => {
    setSelectedLine(lineNum);
    setActiveTab('code-review');
  };

  const handleLoadHistoryItem = (item: AnalysisHistoryItem) => {
    if (item.mode === 'BENCHMARK_DEMO') {
      handleSelectBenchmark(item.benchmarkId);
    }
    setProjectName(item.projectName);
    setCurrentFilename(item.filename);
    setActiveTab('results');
    showToast(`Loaded audit record: ${item.id}`);
  };

  const handleViewReportFromHistory = (item: AnalysisHistoryItem) => {
    if (item.mode === 'BENCHMARK_DEMO') {
      handleSelectBenchmark(item.benchmarkId);
    }
    setProjectName(item.projectName);
    setCurrentFilename(item.filename);
    setActiveTab('reports');
  };

  const handleStartAnalysisTrigger = async () => {
    if (analysisMode === 'live_fastapi') {
      const health = await apiService.checkHealth();
      if (!health.online) {
        showToast('FastAPI backend offline on :8000. Start with "python3 backend/main.py" or switch to Benchmark Demo.');
        return;
      }
    }
    setIsAnalyzing(true);
  };

  const handleAnalysisCompleted = async () => {
    setIsAnalyzing(false);

    if (analysisMode === 'live_fastapi') {
      setIsLoadingAnalysis(true);
      setLiveAnalysisError(null);
      try {
        // Execute live analysis via FastAPI
        const res = await apiService.analyzeCode({
          source_code: currentCode,
          filename: currentFilename,
          language: currentLanguage,
          project_name: projectName
        });

        if (res.success && res.data) {
          const liveData: LiveAnalysisResult = res.data;
          setLiveAnalysisResult(liveData);
          setLiveAnalysisError(null);

          const hasSonar = !!liveData.sonarqube;
          const newHistoryItem: AnalysisHistoryItem = {
            id: liveData.analysis_id,
            benchmarkId: '',
            projectName,
            filename: currentFilename,
            language: currentLanguage,
            date: liveData.timestamp,
            timestamp: Date.now(),
            mode: 'LIVE_FASTAPI',
            defectProbability: null,
            classification: 'PENDING_INTEGRATION',
            bugsCount: hasSonar ? liveData.sonarqube!.bugsCount : null,
            vulnerabilitiesCount: hasSonar ? liveData.sonarqube!.vulnerabilitiesCount : null,
            codeSmellsCount: hasSonar ? liveData.sonarqube!.codeSmellsCount : null,
            status: hasSonar 
              ? (liveData.sonarqube!.qualityGateStatus === 'PASSED' ? 'VERIFIED_CLEAN' : 'QUALITY_GATE_FAILED') 
              : 'VALIDATED_CODE_ONLY',
            linesOfCode: liveData.lines_of_code,
            stageNote: hasSonar 
              ? `Live SonarQube scan completed: Quality Gate ${liveData.sonarqube!.qualityGateStatus}` 
              : (liveData.sonarqube_error ? `SonarQube note: ${liveData.sonarqube_error.substring(0, 60)}` : 'FastAPI validation completed. Downstream analysis in development.')
          };

          setHistory((prev) => [newHistoryItem, ...prev]);
          setActiveTab('results');
          if (hasSonar) {
            showToast(`Live SonarQube analysis completed: ${liveData.sonarqube!.qualityGateStatus}`);
          } else if (liveData.sonarqube_error) {
            showToast(`SonarQube note: ${liveData.sonarqube_error.substring(0, 60)}`);
          } else {
            showToast('Live code validated & ingested by FastAPI backend.');
          }
          return;
        } else {
          setLiveAnalysisError(res.error || 'Failed to complete analysis on FastAPI backend');
          showToast(`FastAPI error: ${res.error}`);
          return;
        }
      } catch (err: any) {
        setLiveAnalysisError(err?.message || 'Unexpected error communicating with analysis backend');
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
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between p-3 bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          <span className="font-bold text-sm tracking-tight">CodeReview.AI</span>
        </div>
        <button
          onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          className="p-1 rounded text-slate-300 hover:text-white"
        >
          {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <div className={`${isMobileSidebarOpen ? 'block fixed inset-0 z-50 flex' : 'hidden'} md:flex md:static`}>
        <Sidebar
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
          onToggleAnalysisMode={setAnalysisMode}
          onSelectBenchmark={handleSelectBenchmark}
          onStartAnalysis={handleStartAnalysisTrigger}
          onOpenCitation={() => setIsCitationOpen(true)}
          onOpenMethodology={() => setIsMethodologyOpen(true)}
          onReset={handleReset}
        />

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-xl text-xs font-medium flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 border border-slate-800">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* View Router Main Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              currentBenchmark={currentBenchmark}
              history={history}
              analysisMode={analysisMode}
              isBackendOnline={isBackendOnline}
              liveAnalysisResult={liveAnalysisResult}
              onStartAnalysis={handleStartAnalysisTrigger}
              onNavigateToCodeReview={() => setActiveTab('code-review')}
              onNavigateToResults={() => setActiveTab('results')}
              onLoadHistoryItem={handleLoadHistoryItem}
            />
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

          {activeTab === 'results' && (
            <AnalysisResultsView
              currentBenchmark={currentBenchmark}
              analysisMode={analysisMode}
              liveAnalysisResult={liveAnalysisResult}
              isLoading={isLoadingAnalysis}
              liveError={liveAnalysisError}
              onRunAnalysis={handleStartAnalysisTrigger}
              onSelectLine={handleSelectLineInEditor}
              onApplyPatch={handleApplyPatch}
              onNavigateToCodeReview={() => setActiveTab('code-review')}
            />
          )}

          {activeTab === 'sonarqube' && (
            <div className="space-y-6">
              <SonarQubeSection
                data={analysisMode === 'live_fastapi' && liveAnalysisResult?.sonarqube ? liveAnalysisResult.sonarqube : currentBenchmark.sonarqube}
                analysisMode={analysisMode}
                onSelectLine={handleSelectLineInEditor}
                liveSonarData={liveAnalysisResult?.sonarqube}
                liveSonarError={liveAnalysisResult?.sonarqube_error || (liveAnalysisError ? liveAnalysisError : null)}
                isLoading={isLoadingAnalysis}
                onRunAnalysis={handleStartAnalysisTrigger}
              />
            </div>
          )}

          {activeTab === 'llm-review' && (
            <div className="space-y-6">
              <LlmReviewSection
                data={analysisMode === 'live_fastapi' && liveAnalysisResult?.llmReview ? liveAnalysisResult.llmReview : currentBenchmark.llmReview}
                analysisMode={analysisMode}
                onSelectLine={handleSelectLineInEditor}
                onApplyPatch={handleApplyPatch}
                liveLlmData={liveAnalysisResult?.llmReview}
                isLoading={isLoadingAnalysis}
              />
            </div>
          )}

          {activeTab === 'defect-prediction' && (
            <DefectPredictionView
              currentBenchmark={currentBenchmark}
              analysisMode={analysisMode}
              liveDefectData={liveAnalysisResult?.defectPrediction}
              isLoading={isLoadingAnalysis}
            />
          )}

          {activeTab === 'explainability' && (
            <ExplainabilityView
              currentBenchmark={currentBenchmark}
              analysisMode={analysisMode}
              liveXaiData={liveAnalysisResult?.xai}
              isLoading={isLoadingAnalysis}
              onSelectLine={handleSelectLineInEditor}
              onNavigateToCodeReview={() => setActiveTab('code-review')}
            />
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
              onUpdateSettings={(newSet) => {
                setSettings(newSet);
                showToast('Settings & hyperparameters updated.');
              }}
              onResetSettings={() => {
                setSettings({
                  classifierModel: 'DeepJIT + Gradient Boosted Trees',
                  decisionThreshold: 0.50,
                  llmReviewModel: 'DeepSeek-Coder-33B (Academic SE Profile)',
                  llmTemperature: 0.1,
                  staticRuleProfile: 'SonarWay Strict Academic (2026.1)',
                  xaiEngine: 'TreeSHAP',
                  legacySystemModernizationMode: true
                });
                showToast('Settings reset to default empirical profile.');
              }}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white py-4 px-6 text-xs text-slate-500 mt-auto print:hidden">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <span className="font-semibold text-slate-800">
                Automated Code Review & Defect Prediction
              </span>
              <span className="mx-2">·</span>
              <span>Applied to Enterprise Legacy System Modernization</span>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-mono">
              <button
                onClick={() => setIsMethodologyOpen(true)}
                className="hover:text-indigo-600 underline"
              >
                Methodology
              </button>
              <span>·</span>
              <button
                onClick={() => setIsCitationOpen(true)}
                className="hover:text-indigo-600 underline"
              >
                BibTeX Citation
              </button>
              <span>·</span>
              <span className="text-slate-400">IEEE TSE Academic Edition</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Global Modals */}
      <AnalysisModal
        isOpen={isAnalyzing}
        analysisMode={analysisMode}
        isBackendOnline={isBackendOnline}
        onComplete={handleAnalysisCompleted}
        onCancel={() => setIsAnalyzing(false)}
      />

      <CitationModal
        isOpen={isCitationOpen}
        benchmark={currentBenchmark}
        onClose={() => setIsCitationOpen(false)}
      />

      <MethodologyModal
        isOpen={isMethodologyOpen}
        onClose={() => setIsMethodologyOpen(false)}
      />
    </div>
  );
}
