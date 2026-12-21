import { ArrowRight, Compass, FlaskConical, Network } from 'lucide-react';
import type { BenchmarkCase } from '../types';

export function ExplainabilityView({ currentBenchmark }: {currentBenchmark: BenchmarkCase}) {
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
