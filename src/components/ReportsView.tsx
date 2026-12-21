import React from 'react';
import { 
  FileText, 
  Printer, 
  Download, 
  Share2, 
  ShieldCheck, 
  Sparkles, 
  Activity, 
  Network, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  BookOpen,
  FlaskConical,
  Server,
  Clock,
  FileCode2
} from 'lucide-react';
import { BenchmarkCase, LiveAnalysisResult } from '../types';
import { ReviewTimestamp } from './ReviewTimestamp';

interface ReportsViewProps {
  currentBenchmark: BenchmarkCase;
  projectName: string;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  liveAnalysisResult: LiveAnalysisResult | null;
  onOpenCitation: () => void;
  onNavigateToCodeReview: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  currentBenchmark,
  projectName,
  analysisMode,
  liveAnalysisResult,
  onOpenCitation,
  onNavigateToCodeReview
}) => {
  const handlePrint = () => {
    window.print();
  };

  // IN LIVE FASTAPI MODE
  if (analysisMode === 'live_fastapi') {
    if (!liveAnalysisResult) {
      return (
        <div className="space-y-6 max-w-4xl mx-auto">
          <section className="bg-white border border-slate-200 rounded-lg p-10 text-center shadow-2xs space-y-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>

            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
                REPORT NOT AVAILABLE
              </h2>
              <p className="text-xs text-rose-600 font-semibold font-mono">
                Reason: No completed live analysis is available.
              </p>
              <p className="text-xs text-slate-600 leading-relaxed mt-2">
                A live audit report can only be generated after source code has been submitted to and processed by the FastAPI backend. 
                The application does not invent fabricated audit documentation.
              </p>
            </div>

            <div className="pt-2">
              <button
                onClick={onNavigateToCodeReview}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-medium transition-colors"
              >
                <FileCode2 className="w-4 h-4" />
                <span>Go to Code Review Workspace</span>
              </button>
            </div>
          </section>
        </div>
      );
    }

    // Live analysis exists: Render honest live ingestion report
    const exportUrl = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(liveAnalysisResult, null, 2));

    return (
      <div className="space-y-6 max-w-5xl mx-auto print:max-w-none">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Live FastAPI Execution Audit Report
            </h2>
            <span className="text-xs text-slate-500 font-mono">
              Audit ID: {liveAnalysisResult.analysis_id}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded text-xs font-medium hover:bg-slate-800 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <a
              href={exportUrl}
              download={`${liveAnalysisResult.analysis_id}-live-report.json`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-800 rounded text-xs font-medium hover:bg-slate-200 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </a>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-8 shadow-2xs space-y-6 text-xs text-slate-800 font-sans print:border-none print:shadow-none print:p-0">
          <div className="border-b border-slate-200 pb-4 space-y-1">
            <span className="text-[10px] font-mono uppercase font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
              LIVE FASTAPI EXECUTION RECORD
            </span>
            <h1 className="text-xl font-bold text-slate-900 mt-2">
              Code Ingestion & Validation Audit Receipt
            </h1>
            <p className="text-xs text-slate-500 font-mono">
              {liveAnalysisResult.analysis_id} · {liveAnalysisResult.project_name} · <ReviewTimestamp
                timestamp={liveAnalysisResult.timestamp} localTimestamp={liveAnalysisResult.local_timestamp} timeZone={liveAnalysisResult.time_zone}
              /> · {liveAnalysisResult.filename}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <span className="text-[10px] font-mono text-slate-400 block">SOURCE MODULE</span>
              <span className="font-bold font-mono text-sm text-slate-900">{liveAnalysisResult.filename}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <span className="text-[10px] font-mono text-slate-400 block">PROGRAMMING LANGUAGE</span>
              <span className="font-bold uppercase text-sm text-slate-900">{liveAnalysisResult.language}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <span className="text-[10px] font-mono text-slate-400 block">SLOC COUNT</span>
              <span className="font-bold font-mono text-sm text-slate-900">{liveAnalysisResult.lines_of_code} LOC</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
              Subsystem Execution Audit:
            </h3>
            <div className="divide-y divide-slate-200 text-xs">
              <div className="py-2 flex items-center justify-between">
                <span>FastAPI Ingestion & Pydantic Schema Validation</span>
                <span className="font-mono font-bold text-emerald-700">COMPLETED (200 OK)</span>
              </div>
              {liveAnalysisResult.static_analysis && <div className="py-2 flex items-center justify-between">
                <span>{liveAnalysisResult.static_analysis.engine} static analysis</span>
                <span className="font-mono font-bold">{liveAnalysisResult.static_analysis.status.toUpperCase()}
                  {liveAnalysisResult.static_analysis.status === 'completed' && ` · ${liveAnalysisResult.static_analysis.findings.length} findings`}
                </span>
              </div>}
              {!!liveAnalysisResult.boundary_findings?.length && <div className="py-2 flex items-center justify-between">
                <span>Documented boundary checks</span>
                <span className="font-mono font-bold">{liveAnalysisResult.boundary_findings.length} findings</span>
              </div>}
              {(!liveAnalysisResult.static_analysis || liveAnalysisResult.services_status.sonarqube !== 'disabled') &&
                <div className="py-2 flex items-center justify-between">
                  <span>SonarQube Static Analysis</span>
                  <span className="font-mono font-bold">{liveAnalysisResult.services_status.sonarqube.toUpperCase()}</span>
                </div>}
              <div className="py-2 flex items-center justify-between">
                <span>LLM Semantic Code Review</span>
                <span className="font-mono font-bold text-slate-700">{liveAnalysisResult.services_status.llm_review.replaceAll('_', ' ').toUpperCase()}</span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span>ML Defect Prediction Classifier</span>
                <span className="font-mono font-bold text-slate-500">{liveAnalysisResult.services_status.defect_prediction.replaceAll('_', ' ').toUpperCase()}</span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span>SHAP feature contributions</span>
                <span className="font-mono font-bold text-slate-500">{(liveAnalysisResult.explainability?.status ?? 'unavailable').replaceAll('_', ' ').toUpperCase()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // BENCHMARK DEMO MODE: Render benchmark report with prominent Demonstration Label
  const handleDownloadDemoJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(currentBenchmark, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${currentBenchmark.id}-benchmark-report.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto print:max-w-none">
      {/* Action Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Benchmark Ground Truth Audit Report
          </h2>
          <span className="text-xs text-slate-500 font-mono">
            Document ID: DEMO-{currentBenchmark.id.toUpperCase()}-2026
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded text-xs font-medium hover:bg-slate-800 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>

          <button
            onClick={handleDownloadDemoJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-800 rounded text-xs font-medium hover:bg-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={onOpenCitation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-800 rounded text-xs font-medium hover:bg-slate-200 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Cite / BibTeX</span>
          </button>
        </div>
      </div>

      {/* Printable Report Document Body */}
      <div className="bg-white border border-slate-200 rounded-lg p-8 shadow-2xs space-y-6 text-xs text-slate-800 font-sans print:border-none print:shadow-none print:p-0">
        <div className="border-b border-slate-200 pb-4 space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded">
                BENCHMARK / DEMONSTRATION REPORT
              </span>
              <h1 className="text-xl font-bold text-slate-900 mt-2">
                Empirical Benchmark Reference Quality Report
              </h1>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Target: {currentBenchmark.filename} · Reference Source: {currentBenchmark.benchmarkSource}
              </p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
              NOT A LIVE SCAN
            </span>
          </div>
        </div>

        <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-lg text-xs text-amber-950">
          <span className="font-bold block mb-1">Academic Ground Truth Disclaimer:</span>
          <p className="leading-relaxed text-[11px] text-slate-700">
            This document contains reference findings compiled from historical peer-reviewed software engineering benchmark suites. 
            It serves as a ground-truth baseline for defect verification and evaluation.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
            Benchmark Case Details:
          </h3>
          <p className="text-slate-600 leading-relaxed text-xs">
            {currentBenchmark.description}
          </p>
        </div>
      </div>
    </div>
  );
};
