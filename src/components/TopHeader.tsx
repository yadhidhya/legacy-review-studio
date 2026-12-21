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
  FileCode2,
  Download
} from 'lucide-react';
import { BENCHMARK_CASES } from '../data/benchmarks';
import { BenchmarkCase } from '../types';
import { AppearanceSwitch } from './AppearanceSwitch';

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
  accountEmail?: string;
  onAccountAction: () => void;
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
  onReset,
  accountEmail,
  onAccountAction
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
      case 'sonarqube': return analysisMode === 'live_fastapi' ? 'Static Analysis' : 'SonarQube';
      case 'llm-review': return 'Gemini review';
      default: return 'Overview';
    }
  };

  const isLive = analysisMode === 'live_fastapi';

  return <header className="studio-bar"><div className="breadcrumb"><Layers size={15}/> Workspace <ChevronRight size={13}/> <strong>{getTabLabel(activeTab)}</strong></div>
    <div className="mode-switch" aria-label="Analysis mode">{(['live_fastapi','benchmark_demo'] as const).map(mode=><button key={mode} onClick={()=>onToggleAnalysisMode(mode)} aria-pressed={analysisMode===mode}>{mode==='live_fastapi'?<Server size={13}/>:<FlaskConical size={13}/>} {mode==='live_fastapi'?'Live API':'Benchmark Demo'}</button>)}</div>
    {!isLive && <select aria-label="Benchmark case" value={currentBenchmark.id} onChange={e=>onSelectBenchmark(e.target.value)}>{BENCHMARK_CASES.map(b=><option key={b.id} value={b.id}>{b.filename}</option>)}</select>}
    <AppearanceSwitch />
    <a className="secondary" href="/downloads/Legacy-Review-Studio.apk" download>
      <Download size={15} aria-hidden="true" /> Android APK
    </a>
    <button type="button" className="secondary" title={accountEmail} onClick={onAccountAction}>
      {accountEmail ? 'Sign out' : 'Sign in'}
    </button>
    <button title="Methodology" aria-label="Methodology" onClick={onOpenMethodology}><BookOpen size={16}/></button><button aria-label="Citation" title="Citation" onClick={onOpenCitation}><Share2 size={16}/></button>
    <a className="text-xs underline underline-offset-2" href="/privacy/">Privacy</a>
    </header>;
};
