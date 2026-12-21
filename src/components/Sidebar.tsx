import React from 'react';
import { 
  LayoutDashboard, 
  Code2, 
  CheckSquare, 
  Activity, 
  Network, 
  History, 
  FileText, 
  Settings, 
  ShieldCheck, 
  ChevronRight, 
  Layers, 
  Sparkles, 
  ExternalLink,
  Server,
  FlaskConical
} from 'lucide-react';
import { BenchmarkCase } from '../types';
import type { WorkspaceTab } from '../services/workspaceNavigation';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: WorkspaceTab) => void;
  currentBenchmark: BenchmarkCase;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  issuesCount: number;
  defectProbability: number;
  health: Record<string, string | undefined>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentBenchmark,
  analysisMode,
  issuesCount,
  defectProbability,
  health
}) => {
  const isLive = analysisMode === 'live_fastapi';

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null
    },
    {
      id: 'code-review',
      label: 'Code Review',
      icon: Code2,
      badge: isLive ? 'Live' : currentBenchmark.language.toUpperCase()
    },
    {
      id: 'results',
      label: 'Analysis Results',
      icon: CheckSquare,
      badge: isLive ? null : `${issuesCount} Demo`,
      badgeColor: 'bg-amber-900/60 text-amber-200 border border-amber-800'
    },
    {
      id: 'sonarqube',
      label: isLive ? 'Static Analysis' : 'SonarQube Analysis',
      icon: Layers,
      badge: isLive ? null : 'SonarWay',
      badgeColor: isLive ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-900/60 text-amber-200 border border-amber-800'
    },
    {
      id: 'llm-review',
      label: 'LLM Semantic Review',
      icon: Sparkles,
      badge: isLive ? 'Gemini' : 'Defects4J',
      badgeColor: isLive ? 'bg-slate-800 text-slate-400' : 'bg-amber-900/60 text-amber-200 border border-amber-800'
    },
    {
      id: 'defect-prediction',
      label: 'Defect Prediction',
      icon: Activity,
      badge: isLive ? 'Not Implemented' : `${(defectProbability * 100).toFixed(0)}% Demo`,
      badgeColor: isLive ? 'bg-slate-800 text-slate-400' : 'bg-amber-900/60 text-amber-200 border border-amber-800'
    },
    {
      id: 'explainability',
      label: 'Explainability (XAI)',
      icon: Network,
      badge: isLive ? 'Not Implemented' : 'Demo SHAP',
      badgeColor: isLive ? 'bg-slate-800 text-slate-400' : 'bg-amber-900/60 text-amber-200 border border-amber-800'
    },
    {
      id: 'history',
      label: 'Analysis History',
      icon: History,
      badge: null
    },
    {
      id: 'reports',
      label: 'Audit Reports',
      icon: FileText,
      badge: null
    },
    {
      id: 'settings',
      label: 'Settings & Roadmap',
      icon: Settings,
      badge: null
    }
  ] as const;

  return <aside className="studio-nav"><div className="brand"><img src="/icons/studio-192.png" width="39" height="39" alt="" className="mr-2.5 shrink-0 rounded-xl"/><div className="text-base leading-tight tracking-tight">Legacy Review<br/><b>Studio</b></div></div>
    <nav aria-label="Workspace navigation">{['Workspace','Analysis tools','Manage'].map((group,i)=><section key={group}><h2>{group}</h2>
      {navItems.slice([0,3,7][i],[3,7,10][i]).map(item=><button key={item.id} aria-current={activeTab===item.id?'page':undefined} onClick={()=>setActiveTab(item.id)}><item.icon size={16}/>{item.label}</button>)}</section>)}</nav>
    <div className="nav-foot"><Server size={15}/>{isLive?'Local workspace':'Benchmark Demo'}</div>
    <details className="nav-health"><summary>Service health</summary>
      {Object.entries(health).map(([name,state]) => <div key={name}><span>{name}</span><span>{(state ?? 'Unknown').replaceAll('_',' ')}</span></div>)}
    </details></aside>;
};
