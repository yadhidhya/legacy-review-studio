import { Activity, ArrowUpRight, ArrowRight, FileCode2, GitPullRequest, Plus, Cpu, Server, ScanLine, Terminal, Network, Sparkles, Gauge } from 'lucide-react';
import { MetricCard, StatusBadge } from './WorkspaceMetrics';
import type { AnalysisHistoryItem } from '../types';

interface Props {
  filename: string;
  code: string;
  language: string;
  history: AnalysisHistoryItem[];
  demo: boolean;
  backendOnline: boolean;
  gemini?: string;
  staticAnalysis?: string;
  ml?: string;
  shap?: string;
  risk?: number | null;
  riskDetail: string;
  onNew: () => void;
  onHistory: () => void;
  onResults: () => void;
}
export function DashboardView(p: Props) {
  const runs = p.history.filter(row => row.mode === (p.demo ? 'BENCHMARK_DEMO' : 'LIVE_FASTAPI'));
  const lines = p.code.split('\n');
  const services = [
    { name: 'FastAPI', icon: Server, state: p.backendOnline ? 'Online' : 'Unavailable' },
    { name: 'Gemini', icon: Sparkles, state: p.gemini || 'Unknown' },
    { name: 'Static analysis', icon: ScanLine, state: p.staticAnalysis || 'Unknown' },
    { name: 'ML classifier', icon: Cpu, state: p.ml || 'Unknown' },
    { name: 'SHAP explainer', icon: Network, state: p.shap || 'Unknown' }
  ];
  return <div className="work-page">
    <div className="heading"><div><h1>Workspace overview</h1><p>AI-assisted code review for legacy systems</p></div><button className="primary" onClick={p.onNew}><Plus size={16}/>New Review</button></div>
    <section className="draft-card">
      <div className="draft-intro"><span className="kicker"><FileCode2 size={14}/>{p.demo ? 'Benchmark source' : 'Current source'}</span><h2>{p.filename}</h2><p className="mono">{p.language} <span> / </span> {lines.length} lines</p><button className="secondary" onClick={p.onNew}>Open editor <ArrowUpRight size={15}/></button></div>
      <div className="preview-grid"><div className="preview-window"><div className="window-title"><Terminal size={14}/>Source preview<span className="window-dots" aria-hidden="true">● ● ●</span></div>{lines.slice(0,5).map((line,i)=><div className="preview-line" key={i}><i>{i+1}</i><code>{line || ' '}</code></div>)}</div></div>
    </section>
    <div className="metrics-strip">
      <MetricCard icon={GitPullRequest} label="Review activity" value={String(runs.length)} detail={p.demo ? 'Benchmark history' : 'Live review history'}/>
      <MetricCard icon={Gauge} label={p.demo ? 'Benchmark risk' : 'Latest predicted risk'} value={p.risk == null ? '—' : (100*p.risk).toFixed(p.demo ? 1 : 2)+'%'} detail={p.riskDetail}/>
      <MetricCard icon={Activity} label="Current source length" value={String(lines.length)} detail={p.language + ' · lines including blanks'}/>
    </div>
    <div className="dashboard-grid"><section className="panel"><div className="section-head"><h2>Recent reviews</h2><button className="link" onClick={p.onHistory}>History <ArrowRight size={14}/></button></div>
    {runs.length ? runs.slice(0,5).map(row=><div className="review-row" key={row.id}><FileCode2 size={17}/><div><strong>{row.filename}</strong><small>{row.language} · {row.status.toLowerCase().replaceAll('_',' ')}</small></div></div>) : <div className="empty"><GitPullRequest size={26}/><strong>No reviews yet</strong><p>Submit a file to see its review here.</p><button className="link" onClick={p.onNew}>Start a review <ArrowRight size={14}/></button></div>}</section>
    <section className="panel"><div className="section-head"><h2>Live service health</h2><Activity size={16}/></div>{services.map(s=><div className="service-row" key={s.name}><span><s.icon size={16}/>{s.name}</span><StatusBadge state={s.state}/></div>)}</section></div>
  </div>;
}
