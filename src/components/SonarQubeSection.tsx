import React, { useState } from 'react';
import { 
  AlertOctagon, 
  AlertTriangle, 
  Bug, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  Search, 
  ExternalLink, 
  ChevronRight, 
  Filter, 
  ArrowUpRight,
  FlaskConical,
  Server,
  Layers,
  CheckCircle,
  CircleDot
} from 'lucide-react';
import { SonarQubeResult, SonarSeverity, SonarIssueType } from '../types';

interface SonarQubeSectionProps {
  data: SonarQubeResult;
  analysisMode?: 'live_fastapi' | 'benchmark_demo';
  onSelectLine: (line: number) => void;
}

export const SonarQubeSection: React.FC<SonarQubeSectionProps> = ({
  data,
  analysisMode = 'live_fastapi',
  onSelectLine
}) => {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // IN LIVE FASTAPI MODE: Honest display of SonarQube implementation state
  if (analysisMode === 'live_fastapi') {
    const pendingSteps = [
      { step: 1, title: 'Local SonarQube server', detail: 'Running SonarQube Community Edition Docker container' },
      { step: 2, title: 'Scanner execution', detail: 'Triggering sonar-scanner CLI via backend service' },
      { step: 3, title: 'Web API retrieval', detail: 'Querying /api/issues/search and /api/measures/component' },
      { step: 4, title: 'Result mapping', detail: 'Parsing Quality Gate status and issue taxonomy into schema' },
      { step: 5, title: 'Frontend display', detail: 'Real-time rendering of validated SonarQube findings' }
    ];

    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                Static Analysis Subsystem
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                SONARQUBE STATIC ANALYSIS
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200 self-start sm:self-center">
              <Clock className="w-3.5 h-3.5" />
              <span>Status: IN DEVELOPMENT</span>
            </span>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs text-slate-700">
            <span className="font-bold text-slate-900 block text-xs">Current state:</span>
            <p className="leading-relaxed">
              Backend integration structure exists in <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono">backend/services/sonarqube_service.py</code>. 
              The application does not display fake bugs, vulnerabilities, code smells, or synthetic quality gate ratings.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pending Implementation Milestones:
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden text-xs">
              {pendingSteps.map((s) => (
                <div key={s.step} className="p-3.5 bg-white flex items-start gap-3 hover:bg-slate-50 transition-colors">
                  <div className="w-5 h-5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center font-mono font-bold text-[10px] shrink-0 mt-0.5">
                    {s.step}
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block">{s.title}</span>
                    <span className="text-[11px] text-slate-500 mt-0.5 block">{s.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // BENCHMARK DEMO MODE: Display empirical benchmark dataset with explicit Demo tag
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
