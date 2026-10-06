import React from 'react';
import { 
  Play, 
  ArrowRight, 
  ShieldCheck, 
  AlertTriangle, 
  Bug, 
  ShieldAlert, 
  Activity, 
  CheckCircle2, 
  FileCode2, 
  Clock, 
  Sparkles, 
  Layers, 
  Server, 
  Cpu, 
  Network, 
  FlaskConical,
  Database,
  Terminal,
  CircleDot,
  CheckCircle
} from 'lucide-react';
import { BenchmarkCase, AnalysisHistoryItem, LiveAnalysisResult } from '../types';

interface DashboardViewProps {
  currentBenchmark: BenchmarkCase;
  history: AnalysisHistoryItem[];
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  isBackendOnline: boolean;
  liveAnalysisResult: LiveAnalysisResult | null;
  onStartAnalysis: () => void;
  onNavigateToCodeReview: () => void;
  onNavigateToResults: () => void;
  onLoadHistoryItem: (item: AnalysisHistoryItem) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentBenchmark,
  history,
  analysisMode,
  isBackendOnline,
  liveAnalysisResult,
  onStartAnalysis,
  onNavigateToCodeReview,
  onNavigateToResults,
  onLoadHistoryItem
}) => {
  const liveHistory = history.filter(h => h.mode === 'LIVE_FASTAPI');
  const demoHistory = history.filter(h => h.mode === 'BENCHMARK_DEMO');

  const roadmapSteps = [
    { phase: 'PHASE 1', title: 'Frontend UI & Code Inspection Workspace', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 2', title: 'FastAPI Backend Architecture & Request Validation', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 3', title: 'SonarQube Scanner & Web API Integration', status: 'IMPLEMENTED', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    { phase: 'PHASE 4', title: 'LLM Semantic Code Review Engine Binding', status: 'NOT IMPLEMENTED YET', badge: 'bg-slate-100 text-slate-600 border-slate-200', icon: CircleDot },
    { phase: 'PHASE 5', title: 'ML Defect Prediction Model Artifact (scikit-learn/XGBoost)', status: 'NOT IMPLEMENTED YET', badge: 'bg-slate-100 text-slate-600 border-slate-200', icon: CircleDot },
    { phase: 'PHASE 6', title: 'TreeSHAP & Saliency Attribution Integration', status: 'NOT IMPLEMENTED YET', badge: 'bg-slate-100 text-slate-600 border-slate-200', icon: CircleDot },
    { phase: 'PHASE 7', title: 'Persistent Database & Full Legacy Modernization Integration', status: 'NOT IMPLEMENTED YET', badge: 'bg-slate-100 text-slate-600 border-slate-200', icon: CircleDot }
  ];

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                Final-Year Engineering Project
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-xs text-slate-600 font-mono">
                Automated Code Review & Defect Prediction
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                Mode: {analysisMode === 'live_fastapi' ? 'Live FastAPI Backend' : 'Benchmark Demo Suite'}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug">
              Automated Code Review and Defect Prediction
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Applied to enterprise legacy system modernization via large language model-assisted semantic review, 
              SonarQube AST static verification, machine learning defect probability classifiers, and game-theoretic 
              TreeSHAP explainability.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Current Phase:</span>
              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[11px] font-bold border border-indigo-200">
                Phase 3 — Backend + SonarQube Integration
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              onClick={onNavigateToCodeReview}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-md shadow-xs transition-colors active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>{analysisMode === 'live_fastapi' ? 'Submit Code to FastAPI' : 'Inspect Benchmark Case'}</span>
            </button>

            <button
              onClick={onNavigateToResults}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs rounded-md transition-colors"
            >
              <span>{analysisMode === 'live_fastapi' ? 'Check Live Results' : 'View Benchmark Ground Truth'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Honest Implementation Status Overview (Replaces fabricated metrics) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Project Implementation Status
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Honest status of system components and subsystems in accordance with project architecture.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-slate-500">FastAPI Server:</span>
            <span className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded text-[11px] ${
              isBackendOnline ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isBackendOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {isBackendOnline ? 'ONLINE (port 8000)' : 'OFFLINE'}
            </span>
          </div>
        </div>

        {/* Status Grid Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Frontend */}
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Frontend UI</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                IMPLEMENTED
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              React 19, TypeScript, Vite 8, responsive code viewer and multi-view navigation.
            </p>
          </div>

          {/* FastAPI Backend */}
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">FastAPI Backend</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                IMPLEMENTED
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              CORS enabled, health check, schema validation and POST /api/analyze router.
            </p>
          </div>

          {/* Code Upload */}
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Code Ingestion</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                IMPLEMENTED
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              File upload, multi-language detection (Java, Python, C++, TS, Go), and editor synchronization.
            </p>
          </div>

          {/* SonarQube */}
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">SonarQube Static</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                IMPLEMENTED
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Local scanner CLI runner, temporary project analysis, Compute Engine polling, and Web API integration.
            </p>
          </div>

          {/* LLM Review */}
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">LLM Semantic Review</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                IN DEVELOPMENT
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              LLM service structure created. Live model API integration pending API key activation.
            </p>
          </div>

          {/* ML Defect Prediction */}
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">ML Defect Prediction</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded">
                NOT IMPLEMENTED
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Planned pipeline: Metric extraction &rarr; Trained scikit-learn / XGBoost model artifact.
            </p>
          </div>

          {/* SHAP / XAI */}
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">SHAP / XAI Explainer</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded">
                NOT IMPLEMENTED
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              TreeSHAP explainer interface defined. Live Shapley computations will bind to ML model.
            </p>
          </div>

          {/* Database */}
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Database Storage</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded">
                NOT IMPLEMENTED
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Session state held in React memory. Database integration will be added in Phase 7.
            </p>
          </div>
        </div>
      </section>

      {/* Development Roadmap (Section 13) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Project Development Roadmap
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Final-Year Engineering Milestone Tracker
          </span>
        </div>

        <div className="space-y-2 text-xs">
          {roadmapSteps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div 
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors gap-2"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-slate-500 w-16 shrink-0">
                    {step.phase}
                  </span>
                  <span className="text-slate-900 font-medium">
                    {step.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:self-center self-start">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${step.badge}`}>
                    <Icon className="w-3 h-3" />
                    <span>{step.status}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active System Context & History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Inspected Module (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                {analysisMode === 'live_fastapi' 
                  ? 'Live Workspace Target' 
                  : `Benchmark Case Study: ${currentBenchmark.filename}`}
              </h3>
            </div>

            <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
              analysisMode === 'live_fastapi'
                ? liveAnalysisResult
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-slate-100 text-slate-700'
                : 'bg-amber-100 text-amber-800'
            }`}>
              {analysisMode === 'live_fastapi' 
                ? (liveAnalysisResult ? 'LIVE CODE INGESTED' : 'AWAITING CODE SUBMISSION')
                : 'BENCHMARK GROUND TRUTH'}
            </span>
          </div>

          {analysisMode === 'live_fastapi' ? (
            liveAnalysisResult ? (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-md">
                  <span className="font-bold text-indigo-900 block text-xs">
                    FastAPI Ingestion Completed: {liveAnalysisResult.analysis_id}
                  </span>
                  <p className="text-slate-700 text-[11px] mt-1 leading-relaxed">
                    {liveAnalysisResult.message}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">FILE</span>
                    <span className="font-bold text-slate-800">{liveAnalysisResult.filename}</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">LANGUAGE</span>
                    <span className="font-bold uppercase text-slate-800">{liveAnalysisResult.language}</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">LINES</span>
                    <span className="font-bold text-slate-800">{liveAnalysisResult.lines_of_code} LOC</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center border border-dashed border-slate-200 rounded-lg space-y-2 text-xs">
                <FileCode2 className="w-8 h-8 text-slate-300 mx-auto" />
                <h4 className="font-bold text-slate-800">No Live Code Submitted Yet</h4>
                <p className="text-slate-500 text-[11px] max-w-sm mx-auto">
                  Switch to the Code Review workspace, upload or select a source file, and run Live Analysis via FastAPI.
                </p>
                <button
                  onClick={onNavigateToCodeReview}
                  className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-medium"
                >
                  Open Code Workspace &rarr;
                </button>
              </div>
            )
          ) : (
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-md">
                <span className="font-bold text-amber-900 block text-xs">
                  BENCHMARK / DEMONSTRATION DATA (Peer-Reviewed SE Ground Truth)
                </span>
                <p className="text-slate-700 text-[11px] mt-1 leading-relaxed">
                  {currentBenchmark.description}
                </p>
              </div>
              <div className="flex items-center justify-between text-slate-500 font-mono text-[11px]">
                <span>Source: {currentBenchmark.benchmarkSource}</span>
                <span>Language: {currentBenchmark.language.toUpperCase()}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Recent Analyses (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                {analysisMode === 'live_fastapi' ? 'Live Analysis Audit Runs' : 'Benchmark Case Studies'}
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              {analysisMode === 'live_fastapi' ? `${liveHistory.length} Live Runs` : `${demoHistory.length} Benchmarks`}
            </span>
          </div>

          {analysisMode === 'live_fastapi' ? (
            liveHistory.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 space-y-1">
                <p className="font-bold text-slate-700">NO LIVE ANALYSES YET</p>
                <p className="text-[11px]">
                  Analyses performed in Live FastAPI mode will appear here with exact timestamp and audit ID.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {liveHistory.slice(0, 3).map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-slate-900 block">{item.id}</span>
                      <span className="text-[11px] text-slate-500">{item.filename} ({item.language})</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                      LIVE API
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="divide-y divide-slate-100 text-xs font-mono">
              {demoHistory.slice(0, 4).map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 block text-[11px]">{item.id}</span>
                    <span className="font-sans text-[11px] text-slate-500">{item.projectName}</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    BENCHMARK
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
