import type { LucideIcon } from 'lucide-react';

export function StatusBadge({ state }: { state: string }) {
  const value = state.toLowerCase();
  const tone = ['online', 'configured', 'completed', 'connected', 'ready', 'passed'].includes(value) ? 'mint'
    : ['failed', 'error', 'offline', 'critical', 'high', 'blocker'].includes(value) ? 'rose'
    : ['unconfigured', 'development_baseline', 'medium', 'major', 'warning'].includes(value) ? 'amber' : 'slate';
  return <span className={'status-badge ' + tone}><i aria-hidden="true"/>{state.replaceAll('_', ' ')}</span>;
}

export function MetricCard({icon: Icon, label, value, detail}: {
  icon: LucideIcon; label: string; value: string; detail: string;
}) {
  return <div className="metric-card"><span className="metric-label"><Icon size={16}/>{label}</span>
    <strong>{value}</strong><small>{detail}</small></div>;
}

export function RiskMeter({value, threshold}: {value: number; threshold: number}) {
  return <div className="risk-track" role="meter" aria-label="Predicted defect risk" aria-valuemin={0}
    aria-valuemax={100} aria-valuenow={value * 100} aria-valuetext={`${(value * 100).toFixed(2)}%, threshold ${threshold * 100}%`}>
    <span style={{width: value * 100 + '%'}}/><i style={{left: threshold * 100 + '%'}}/></div>;
}
