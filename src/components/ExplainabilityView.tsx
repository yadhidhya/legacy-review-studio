import React, { useState } from 'react';
import { 
  Network, 
  HelpCircle, 
  Layers, 
  ArrowRight, 
  ArrowDown,
  Sparkles, 
  Compass, 
  GitCommit, 
  Flame, 
  CheckCircle2, 
  AlertTriangle,
  Info,
  Clock,
  FlaskConical,
  CircleDot
} from 'lucide-react';
import { BenchmarkCase, XaiExplanationResult, ShapFeature } from '../types';

interface ExplainabilityViewProps {
  currentBenchmark: BenchmarkCase;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  onSelectLine: (line: number) => void;
  onNavigateToCodeReview: () => void;
  liveXaiData?: XaiExplanationResult | null;
  isLoading?: boolean;
}

export const ExplainabilityView: React.FC<ExplainabilityViewProps> = ({
  currentBenchmark,
  analysisMode,
  onSelectLine,
  onNavigateToCodeReview,
  liveXaiData,
  isLoading = false
}) => {
  // IN LIVE FASTAPI MODE
  if (analysisMode === 'live_fastapi') {
    if (isLoading) {
      return (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-8 shadow-2xs text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center mx-auto">
              <Network className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-bold text-slate-900">
                Computing Shapley Feature Attributions...
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Evaluating marginal feature contributions φ_i via TreeSHAP explainer algorithm.
              </p>
            </div>
          </section>
        </div>
      );
    }

    if (liveXaiData) {
      return (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    IMPLEMENTED
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    Engine: {liveXaiData.explainerMethod}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  SHAP / EXPLAINABLE AI ATTRIBUTIONS
                </h2>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1.5">
              <span className="font-bold text-slate-900 block text-xs">Counterfactual Recommendation:</span>
              <p className="leading-relaxed">{liveXaiData.counterfactualSynthesis}</p>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Feature Attributions (φ):
              </h3>
              <div className="space-y-2">
                {liveXaiData.features.map((feat: ShapFeature) => (
                  <div key={feat.featureName} className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{feat.label}</span>
                      <span className="text-[11px] text-slate-500 block">{feat.empiricalContext}</span>
                    </div>
                    <span className={`font-mono font-bold ${feat.shapValue > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {feat.shapValue > 0 ? `+${feat.shapValue.toFixed(3)}` : feat.shapValue.toFixed(3)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      );
    }

    const pipelineSteps = [
      { step: 1, title: 'ML Prediction', desc: 'Probability output f(x) computed by trained defect classifier' },
      { step: 2, title: 'SHAP TreeExplainer', desc: 'Python `shap` library executing game-theoretic Shapley subset permutations' },
      { step: 3, title: 'Feature Contributions', desc: 'Exact marginal additive attributions φ_i satisfying efficiency and symmetry' },
      { step: 4, title: 'Human-Readable Explanation', desc: 'Contextual synthesis and counterfactual decision boundary recommendations' }
    ];

    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                Interpretability Subsystem
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                EXPLAINABLE AI (XAI)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 self-start sm:self-center">
              <CircleDot className="w-3.5 h-3.5 text-slate-500" />
              <span>Status: NOT IMPLEMENTED YET</span>
            </span>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1.5">
            <span className="font-bold text-slate-900 block text-xs">Implementation Note:</span>
            <p className="leading-relaxed">
              Explainable AI (TreeSHAP / LIME) is not yet implemented in the live backend. 
              The application does not invent fabricated Shapley feature attributions, simulated token-level gradient weights, or synthetic counterfactual explanations.
            </p>
          </div>

          {/* Planned Pipeline Visual Diagram */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Planned Interpretability Pipeline:
            </h3>

            <div className="max-w-xl mx-auto space-y-2 py-2 text-xs">
              {pipelineSteps.map((step, idx) => (
                <React.Fragment key={step.step}>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between shadow-2xs">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center font-mono font-bold text-xs shrink-0">
                        {step.step}
                      </span>
                      <div>
                        <span className="font-bold text-slate-900 text-xs block">{step.title}</span>
                        <span className="text-[11px] text-slate-500 block">{step.desc}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-600 font-semibold shrink-0">
                      Phase 6
                    </span>
                  </div>

                  {idx < pipelineSteps.length - 1 && (
                    <div className="flex justify-center py-0.5">
                      <ArrowDown className="w-4 h-4 text-slate-400" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // BENCHMARK DEMO MODE: Display reference peer-reviewed SHAP explanations
  const xai = currentBenchmark.xai;
  const isHighRisk = currentBenchmark.defectPrediction.classification === 'DEFECT_PRONE';

  const sortedFeatures = [...xai.features].sort(
    (a, b) => Math.abs(b.shapValue) - Math.abs(a.shapValue)
  );

  const maxAbsShap = Math.max(...xai.features.map(f => Math.abs(f.shapValue)), 0.1);

  return (
    <div className="space-y-6">
      {/* Benchmark Demo Notice */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-4 flex items-center gap-2.5 text-xs text-amber-950">
        <FlaskConical className="w-5 h-5 text-amber-600 shrink-0" />
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">BENCHMARK / DEMONSTRATION DATA</span>
            <span className="text-[10px] font-mono px-2 py-0.2 rounded font-bold bg-amber-200/80 text-amber-900 border border-amber-300">
              REFERENCE TREESHAP ATTRIBUTIONS
            </span>
          </div>
          <p className="text-[11px] text-slate-600 mt-0.5">
            The Shapley values and feature directions below represent empirical reference attributions for {currentBenchmark.filename}, not live backend calculations.
          </p>
        </div>
      </div>

      {/* Top Explanation Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Explainable AI (XAI) Attribution Dashboard
              </h2>
              <span className="text-xs text-slate-500 font-mono">
                Methodology: TreeSHAP (Lundberg & Lee) Additive Shapley Decomposition
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <div className="bg-slate-50 border border-slate-200 px-3 py-1 rounded">
              <span className="text-slate-500 mr-1.5">Base E[f(x)]:</span>
              <span className="font-bold text-slate-900">{xai.baseExpectedValue.toFixed(3)}</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            <div className="bg-slate-50 border border-slate-200 px-3 py-1 rounded">
              <span className="text-slate-500 mr-1.5">Predicted f(x):</span>
              <span className="font-bold text-indigo-700">{xai.modelOutputScore.toFixed(3)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SHAP Feature Contribution Bar Chart */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              SHAP Local Feature Importance (Shapley Values φ_i)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Marginal contribution of each software metric to the benchmark defect score.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block"></span>
              <span className="text-slate-700">Increases Risk (+φ)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block"></span>
              <span className="text-slate-700">Decreases Risk (-φ)</span>
            </div>
          </div>
        </div>

        {/* Feature Bars */}
        <div className="space-y-3.5">
          {sortedFeatures.map((feat, idx) => {
            const isPositive = feat.shapValue > 0;
            const barWidthPercent = (Math.abs(feat.shapValue) / maxAbsShap) * 100;

            return (
              <div key={idx} className="border border-slate-100 rounded-lg p-3 bg-slate-50/50 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">
                      {feat.label}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono text-slate-600 bg-white border border-slate-200 px-1.5 py-0.5 rounded text-[11px]">
                      Value: {feat.value}
                    </span>
                  </div>

                  <span className={`font-mono font-bold text-xs tabular-nums ${
                    isPositive ? 'text-rose-700' : 'text-emerald-700'
                  }`}>
                    {isPositive ? `+${feat.shapValue.toFixed(3)}` : feat.shapValue.toFixed(3)}
                  </span>
                </div>

                <div className="relative w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${
                      isPositive ? 'bg-rose-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(barWidthPercent, 100)}%` }}
                  />
                </div>

                <p className="text-[11px] text-slate-500 pt-0.5">
                  {feat.empiricalContext}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Counterfactuals Box */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-3 text-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <Compass className="w-4 h-4 text-indigo-600" />
          <h3 className="font-bold text-slate-900 text-sm">
            Benchmark Counterfactual Synthesis
          </h3>
        </div>

        <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-lg leading-relaxed text-indigo-950 font-mono text-[11px]">
          {xai.counterfactualSynthesis}
        </div>
      </section>
    </div>
  );
};
