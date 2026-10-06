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

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentBenchmark: BenchmarkCase;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  issuesCount: number;
  defectProbability: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentBenchmark,
  analysisMode,
  issuesCount,
  defectProbability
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
      label: 'SonarQube Analysis',
      icon: Layers,
      badge: isLive ? 'Implemented' : 'SonarWay',
      badgeColor: isLive ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-900/60 text-amber-200 border border-amber-800'
    },
    {
      id: 'llm-review',
      label: 'LLM Semantic Review',
      icon: Sparkles,
      badge: isLive ? 'Not Implemented' : 'Defects4J',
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
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 shrink-0 select-none">
      {/* Brand & Application Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
            <ShieldCheck className="w-5 h-5 text-indigo-100" />
          </div>
          <div className="overflow-hidden">
            <span className="text-sm font-bold text-white tracking-tight block truncate">
              CodeReview.AI
            </span>
            <span className="text-[10px] text-slate-400 block truncate font-mono">
              Academic SE Modernization
            </span>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 font-mono">
          Workspace Navigation
        </div>

        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </div>

              {item.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold shrink-0 ${
                    item.badgeColor
                      ? item.badgeColor
                      : isActive
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Current Mode & Target Context Card */}
      <div className="p-3 m-3 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="font-mono">Engine Mode</span>
          <span className={`font-semibold text-[10px] px-1.5 py-0.2 rounded font-mono ${
            isLive ? 'bg-indigo-900 text-indigo-300' : 'bg-amber-900/60 text-amber-300'
          }`}>
            {isLive ? 'Live FastAPI' : 'Benchmark'}
          </span>
        </div>

        <div className="font-mono text-[11px] text-slate-200 truncate font-semibold">
          {isLive ? 'Target File Active' : currentBenchmark.filename}
        </div>

        <div className="text-[11px] text-slate-400 truncate">
          {isLive ? 'Local FastAPI Port 8000' : currentBenchmark.title}
        </div>

        <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span>{isLive ? 'Backend: FastAPI' : 'Dataset: Defects4J'}</span>
          <span className="text-slate-500">SE Lab</span>
        </div>
      </div>

      {/* User / Academic Profile Footer */}
      <div className="p-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2 truncate">
          <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-200">
            SE
          </div>
          <div className="truncate">
            <span className="block text-[11px] text-slate-200 font-medium truncate">
              Academic SE Research
            </span>
            <span className="block text-[9px] text-slate-400 font-mono">
              Final-Year Engineering
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};
