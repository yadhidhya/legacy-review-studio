import React from 'react';
import { 
  Play, 
  RotateCcw, 
  BookOpen, 
  Share2, 
  ChevronRight, 
  Database,
  Layers,
  Sparkles,
  Server,
  FlaskConical,
  FileCode2
} from 'lucide-react';
import { BENCHMARK_CASES } from '../data/benchmarks';
import { BenchmarkCase } from '../types';

interface TopHeaderProps {
  activeTab: string;
  currentBenchmark: BenchmarkCase;
  currentFilename: string;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  isBackendOnline: boolean;
  onToggleAnalysisMode: (mode: 'live_fastapi' | 'benchmark_demo') => void;
  onSelectBenchmark: (id: string) => void;
  onStartAnalysis: () => void;
  onOpenCitation: () => void;
  onOpenMethodology: () => void;
  onReset: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  currentBenchmark,
  currentFilename,
  analysisMode,
  isBackendOnline,
  onToggleAnalysisMode,
  onSelectBenchmark,
  onStartAnalysis,
  onOpenCitation,
  onOpenMethodology,
  onReset
}) => {
  const getTabLabel = (tab: string) => {
    switch (tab) {
      case 'dashboard': return 'Dashboard';
      case 'code-review': return 'Code Review Workspace';
      case 'results': return 'Analysis Results';
      case 'defect-prediction': return 'Defect Prediction';
      case 'explainability': return 'Explainability (XAI)';
      case 'history': return 'Analysis History';
      case 'reports': return 'Audit Reports';
      case 'settings': return 'Settings & Roadmap';
      default: return 'Overview';
    }
  };

  const isLive = analysisMode === 'live_fastapi';

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
      {/* Left: Breadcrumbs & Context */}
      <div className="flex items-center gap-2 text-xs truncate">
        <span className="font-semibold text-slate-800 hidden sm:inline">
          CodeReview.AI
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
        <span className="text-slate-600 font-medium">
          {getTabLabel(activeTab)}
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-mono text-slate-500 truncate max-w-[120px] sm:max-w-[180px]">
          {isLive ? currentFilename : currentBenchmark.filename}
        </span>
      </div>

      {/* Right: Engine Mode Selector & Primary Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Analysis Mode Selector (Live FastAPI vs Benchmark Demo) */}
        <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs">
          <button
            onClick={() => onToggleAnalysisMode('live_fastapi')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded transition-colors font-medium ${
              isLive
                ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Execute live analysis via Python FastAPI server (port 8000)"
          >
            <Server className="w-3 h-3 text-indigo-600" />
            <span>Live FastAPI</span>
            <span className={`w-1.5 h-1.5 rounded-full ml-0.5 ${isBackendOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          </button>

          <button
            onClick={() => onToggleAnalysisMode('benchmark_demo')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded transition-colors font-medium ${
              !isLive
                ? 'bg-white text-amber-800 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Inspect empirical benchmark datasets (Defects4J / CVE Ground Truth)"
          >
            <FlaskConical className="w-3 h-3 text-amber-600" />
            <span>Benchmark Demo</span>
          </button>
        </div>

        {/* Project Selector or Live Target indicator */}
        {!isLive ? (
          <div className="hidden md:flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-xs">
            <Database className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <select
              value={currentBenchmark.id}
              onChange={(e) => onSelectBenchmark(e.target.value)}
              className="bg-transparent text-slate-800 font-medium focus:outline-none cursor-pointer max-w-[130px] sm:max-w-[180px] truncate"
              title="Select Empirical Benchmark Dataset"
            >
              {BENCHMARK_CASES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.language.toUpperCase()})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-1.5 bg-indigo-50/70 border border-indigo-200 rounded-md px-2.5 py-1 text-xs text-indigo-900 font-mono">
            <FileCode2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="truncate max-w-[140px] font-semibold">{currentFilename}</span>
          </div>
        )}

        {/* Primary Action: Start Analysis */}
        <button
          onClick={onStartAnalysis}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-md shadow-xs transition-colors whitespace-nowrap active:scale-[0.98]"
        >
          <Play className="w-3.5 h-3.5 fill-white" />
          <span className="hidden sm:inline">
            {isLive ? 'Run Live Analysis' : 'Inspect Benchmark Case'}
          </span>
          <span className="sm:hidden">Run</span>
        </button>

        {/* Reset */}
        <button
          onClick={onReset}
          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
          title="Reset Source Code to Default"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Methodology Guide */}
        <button
          onClick={onOpenMethodology}
          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors hidden md:inline-flex"
          title="Methodology & Theoretical Grounding"
        >
          <BookOpen className="w-4 h-4" />
        </button>

        {/* Export / Cite */}
        <button
          onClick={onOpenCitation}
          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors hidden md:inline-flex"
          title="Export Academic Citation & JSON Artifacts"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
