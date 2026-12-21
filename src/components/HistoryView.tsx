import React, { useState } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  FileCode, 
  ArrowRight, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  RotateCcw, 
  Eye, 
  FileText,
  Server,
  FlaskConical,
  Clock
} from 'lucide-react';
import { AnalysisHistoryItem } from '../types';
import { ReviewTimestamp } from './ReviewTimestamp';

interface HistoryViewProps {
  history: AnalysisHistoryItem[];
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  onLoadHistoryItem: (item: AnalysisHistoryItem) => void;
  onViewReport: (item: AnalysisHistoryItem) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  analysisMode,
  onLoadHistoryItem,
  onViewReport
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'AUTO' | 'LIVE' | 'DEMO'>('AUTO');

  // Filter based on active analysis mode by default, or user filter
  const effectiveFilter = filterMode === 'AUTO' 
    ? (analysisMode === 'live_fastapi' ? 'LIVE' : 'DEMO')
    : filterMode;

  const currentRecords = history.filter((item) => {
    if (effectiveFilter === 'LIVE' && item.mode !== 'LIVE_FASTAPI') return false;
    if (effectiveFilter === 'DEMO' && item.mode !== 'BENCHMARK_DEMO') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match = `${item.id} ${item.projectName} ${item.filename} ${item.language}`.toLowerCase();
      if (!match.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Analysis History & Audit Trail
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Historical audit records cleanly partitioned between live FastAPI executions and benchmark demonstrations.
          </p>
        </div>

        {/* Mode Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md text-xs font-medium self-start sm:self-center">
          <button
            onClick={() => setFilterMode('LIVE')}
            className={`px-3 py-1 rounded transition-colors flex items-center gap-1.5 ${
              effectiveFilter === 'LIVE' ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Live Analyses ({history.filter(h => h.mode === 'LIVE_FASTAPI').length})</span>
          </button>
          <button
            onClick={() => setFilterMode('DEMO')}
            className={`px-3 py-1 rounded transition-colors flex items-center gap-1.5 ${
              effectiveFilter === 'DEMO' ? 'bg-white text-amber-800 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Benchmark Demo ({history.filter(h => h.mode === 'BENCHMARK_DEMO').length})</span>
          </button>
        </div>
      </section>

      {/* Mode Clarification Banner */}
      {effectiveFilter === 'LIVE' ? (
        <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-3.5 text-xs text-indigo-950 flex items-center gap-2">
          <Server className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            <strong>LIVE FASTAPI AUDIT TRAIL:</strong> Shows only source code executions submitted to and confirmed by the local FastAPI server.
          </span>
        </div>
      ) : (
        <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-950 flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>BENCHMARK / DEMONSTRATION DATA:</strong> Peer-reviewed empirical research case studies (Defects4J, CVE, CPython). Not live model outputs.
          </span>
        </div>
      )}

      {/* Search Bar */}
      <section className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search audit trail by analysis ID, project name, or filename..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </section>

      {/* History Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
        {currentRecords.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500 space-y-2">
            <Clock className="w-8 h-8 text-slate-300 mx-auto" />
            <h4 className="font-bold text-slate-800 text-sm">
              {effectiveFilter === 'LIVE' ? 'NO LIVE ANALYSES YET' : 'NO BENCHMARK RECORDS FOUND'}
            </h4>
            <p className="max-w-sm mx-auto text-[11px] leading-relaxed">
              {effectiveFilter === 'LIVE' 
                ? 'Analyses executed against the FastAPI backend will be logged here with unique audit identifiers and timestamps.'
                : 'No benchmark cases matched your filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-medium">
                  <th className="py-3 px-4 font-mono">Analysis ID</th>
                  <th className="py-3 px-4">Project & File</th>
                  <th className="py-3 px-4">Date / Time</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Execution Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {currentRecords.map((item) => (
                  <tr key={item.id} data-run-mode={item.mode} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {item.id}
                    </td>

                    <td className="py-3.5 px-4 font-sans">
                      <span className="font-semibold text-slate-900 block truncate max-w-xs">
                        {item.projectName}
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                        <span className="font-mono text-indigo-700 font-semibold">{item.filename}</span>
                        <span>·</span>
                        <span className="uppercase text-[10px] bg-slate-100 px-1 rounded">{item.language}</span>
                        <span>·</span>
                        <span>{item.linesOfCode} LOC</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                      <ReviewTimestamp timestamp={item.date} localTimestamp={item.localTimestamp} timeZone={item.timeZone} />
                    </td>

                    <td className="py-3.5 px-4 font-sans">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        item.mode === 'LIVE_FASTAPI'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {item.mode === 'LIVE_FASTAPI' ? 'LIVE ANALYSIS' : 'BENCHMARK / DEMO'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-sans">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {item.status.replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-sans">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.mode === 'BENCHMARK_DEMO' ? (
                          <>
                            <button
                              onClick={() => onLoadHistoryItem(item)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Inspect</span>
                            </button>
                            <button
                              onClick={() => onViewReport(item)}
                              className="px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded transition-colors inline-flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Report</span>
                            </button>
                          </>
                        ) : (
                          <><button onClick={() => onViewReport(item)} className="secondary">Report</button><button
                            onClick={() => onLoadHistoryItem(item)}
                            className="px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded transition-colors inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View Details</span>
                          </button></>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
