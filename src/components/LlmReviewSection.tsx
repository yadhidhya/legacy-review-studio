import React, { useState } from 'react';
import { 
  Sparkles, 
  Check, 
  Copy, 
  ArrowRight, 
  ShieldAlert, 
  Cpu, 
  RefreshCw, 
  Terminal, 
  Zap, 
  CheckCircle, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp,
  Clock,
  FlaskConical,
  CircleDot
} from 'lucide-react';
import { LlmReviewResult, LlmFinding, LlmCategory } from '../types';

interface LlmReviewSectionProps {
  data: LlmReviewResult;
  analysisMode?: 'live_fastapi' | 'benchmark_demo';
  onApplyPatch?: (findingId: string, newSnippet: string) => void;
  onSelectLine: (line: number) => void;
  liveLlmData?: LlmReviewResult | null;
  isLoading?: boolean;
}

export const LlmReviewSection: React.FC<LlmReviewSectionProps> = ({
  data,
  analysisMode = 'live_fastapi',
  onApplyPatch,
  onSelectLine,
  liveLlmData,
  isLoading = false
}) => {
  const [copiedPatchId, setCopiedPatchId] = useState<string | null>(null);
  const [appliedPatches, setAppliedPatches] = useState<Record<string, boolean>>({});

  // IN LIVE FASTAPI MODE
  if (analysisMode === 'live_fastapi') {
    if (isLoading) {
      return (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-8 shadow-2xs text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-bold text-slate-900">
                LLM Semantic Review in Progress...
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Evaluating source code semantics and extracting program invariants.
              </p>
            </div>
          </section>
        </div>
      );
    }

    if (liveLlmData) {
      return (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    IMPLEMENTED
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    Model: {liveLlmData.reviewerModel}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  LLM-ASSISTED CODE REVIEW RESULTS
                </h2>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-2">
              <span className="font-bold text-slate-900 block text-xs">Executive Summary:</span>
              <p className="leading-relaxed">{liveLlmData.executiveSummary}</p>
            </div>

            <div className="space-y-3">
              {liveLlmData.findings.map((finding) => (
                <div key={finding.id} className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-bold text-slate-900">{finding.title}</span>
                    <button
                      onClick={() => onSelectLine(finding.lines[0])}
                      className="font-mono text-indigo-600 hover:text-indigo-800 font-semibold"
                    >
                      Lines {finding.lines[0]}–{finding.lines[1]}
                    </button>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{finding.rootCause}</p>
                  <div className="p-3 bg-slate-50 rounded border border-slate-100">
                    <span className="font-semibold text-slate-800 block text-[11px] mb-0.5">Recommendation:</span>
                    <p className="text-slate-600 text-[11px]">{finding.recommendation}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                Semantic Code Intelligence
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                LLM-ASSISTED CODE REVIEW
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 self-start sm:self-center">
              <CircleDot className="w-3.5 h-3.5 text-slate-500" />
              <span>Status: NOT IMPLEMENTED YET</span>
            </span>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs text-slate-700">
            <span className="font-bold text-slate-900 block text-xs">Current state:</span>
            <p className="leading-relaxed">
              LLM semantic review is not yet implemented. The application does not invent fabricated semantic findings, synthetic confidence scores, or simulated patches in Live FastAPI mode.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs text-slate-600">
            <span className="font-bold block text-slate-800">Pending:</span>
            <p className="leading-relaxed">
              External LLM provider API key configuration, prompt templates for invariant extraction, and patch synthesis pipeline.
            </p>
          </div>
        </section>
      </div>
    );
  }

  // BENCHMARK DEMO MODE: Render reference peer-reviewed ground truth findings
  const handleCopyPatch = (findingId: string, snippet: string) => {
    navigator.clipboard.writeText(snippet);
    setCopiedPatchId(findingId);
    setTimeout(() => setCopiedPatchId(null), 2000);
  };

  const handleApply = (finding: LlmFinding) => {
    if (finding.patch && onApplyPatch) {
      onApplyPatch(finding.id, finding.patch.proposedSnippet);
      setAppliedPatches((prev) => ({ ...prev, [finding.id]: true }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Benchmark Demo Notice */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-4 flex items-center gap-2.5 text-xs text-amber-950">
        <FlaskConical className="w-5 h-5 text-amber-600 shrink-0" />
        <div>
          <span className="font-bold">BENCHMARK / DEMONSTRATION DATA (Defects4J Ground Truth Semantic Findings)</span>
          <p className="text-[11px] text-slate-600 mt-0.5">
            The findings and patches below are empirical ground-truth reference samples from peer-reviewed literature.
          </p>
        </div>
      </div>

      {/* Executive Summary Card */}
      <div className="border border-slate-200 rounded-lg p-5 bg-white shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">Benchmark Reference Model</span>
            <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
              {data.reviewerModel}
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500">
            Grounding Score: {data.hallucinationGroundingScore}%
          </span>
        </div>

        <p className="text-xs text-slate-700 leading-relaxed">
          {data.executiveSummary}
        </p>
      </div>

      {/* Findings List */}
      <div className="space-y-3">
        {data.findings.map((finding) => {
          const isApplied = !!appliedPatches[finding.id];

          return (
            <div key={finding.id} className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-900">{finding.title}</span>
                <span className="font-mono text-indigo-600 font-semibold">
                  Lines {finding.lines[0]}–{finding.lines[1]}
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed">{finding.rootCause}</p>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="font-semibold text-slate-800 block text-[11px] mb-0.5">Recommendation:</span>
                <p className="text-slate-600 text-[11px]">{finding.recommendation}</p>
              </div>

              {finding.patch && (
                <div className="bg-slate-900 text-slate-200 rounded p-3 font-mono text-[11px] space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-indigo-400 font-bold">{finding.patch.diffSummary}</span>
                    <button
                      onClick={() => handleCopyPatch(finding.id, finding.patch!.proposedSnippet)}
                      className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 text-[10px]"
                    >
                      {copiedPatchId === finding.id ? 'Copied' : 'Copy Patch'}
                    </button>
                  </div>
                  <div className="text-emerald-400 bg-emerald-950/40 p-2 rounded whitespace-pre">
                    {finding.patch.proposedSnippet}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
