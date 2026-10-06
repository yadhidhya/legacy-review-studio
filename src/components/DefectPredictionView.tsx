import React from 'react';
import { 
  Activity, 
  Cpu, 
  Database, 
  HelpCircle, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle,
  Info,
  Sliders,
  Layers,
  ArrowRight,
  ArrowDown,
  Clock,
  FlaskConical,
  CircleDot
} from 'lucide-react';
import { BenchmarkCase, DefectPredictionResult } from '../types';

interface DefectPredictionViewProps {
  currentBenchmark: BenchmarkCase;
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  liveDefectData?: DefectPredictionResult | null;
  isLoading?: boolean;
}

export const DefectPredictionView: React.FC<DefectPredictionViewProps> = ({
  currentBenchmark,
  analysisMode,
  liveDefectData,
  isLoading = false
}) => {
  // IN LIVE FASTAPI MODE
  if (analysisMode === 'live_fastapi') {
    if (isLoading) {
      return (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-8 shadow-2xs text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center mx-auto">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-bold text-slate-900">
                Running Defect Prediction...
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Extracting software metrics and computing defect probability classifier score.
              </p>
            </div>
          </section>
        </div>
      );
    }

    if (liveDefectData) {
      const isDefectProne = liveDefectData.classification === 'DEFECT_PRONE';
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
                    Model: {liveDefectData.modelName}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  DEFECT PREDICTION RESULTS
                </h2>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold border ${
                isDefectProne ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}>
                {isDefectProne ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{liveDefectData.classification} ({(liveDefectData.defectProbability * 100).toFixed(1)}%)</span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-center">
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-slate-400 font-mono text-[10px] block">PROBABILITY</span>
                <span className="text-xl font-bold font-mono text-slate-900">
                  {(liveDefectData.defectProbability * 100).toFixed(1)}%
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-slate-400 font-mono text-[10px] block">DECISION BOUNDARY</span>
                <span className="text-xl font-bold font-mono text-slate-900">α = {liveDefectData.decisionThreshold}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-slate-400 font-mono text-[10px] block">AUC-ROC</span>
                <span className="text-xl font-bold font-mono text-slate-900">{liveDefectData.metrics.aucRoc}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100">
                <span className="text-slate-400 font-mono text-[10px] block">BRIER SCORE</span>
                <span className="text-xl font-bold font-mono text-slate-900">{liveDefectData.metrics.brierScore}</span>
              </div>
            </div>
          </section>
        </div>
      );
    }

    const pipelineSteps = [
      { step: 1, title: 'Source Code', desc: 'Raw source files ingested via FastAPI' },
      { step: 2, title: 'Software Metric Extraction', desc: 'McCabe cyclomatic complexity, Halstead vocabulary, SLOC, and churn metrics' },
      { step: 3, title: 'Trained ML Model', desc: 'scikit-learn / XGBoost model artifact (.joblib / .onnx) trained on historical defect repositories' },
      { step: 4, title: 'Defect Probability', desc: 'Calibrated sigmoid probability score P(Defect | Metrics)' },
      { step: 5, title: 'Classification', desc: 'Defect-Prone vs. Clean decision boundary at threshold α = 0.50' }
    ];

    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                Machine Learning Subsystem
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                DEFECT PREDICTION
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
              Machine learning defect classification is not yet implemented in the live backend. 
              The application does not invent fabricated defect probability scores, false accuracy claims, or synthetic ROC metrics.
            </p>
          </div>

          {/* Planned Pipeline Visual Diagram */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Planned Pipeline Architecture:
            </h3>

            <div className="max-w-xl mx-auto space-y-2 py-2">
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
                      Phase 5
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

  // BENCHMARK DEMO MODE: Display empirical research baseline data with prominent label
  const prediction = currentBenchmark.defectPrediction;
  const isHighRisk = prediction.classification === 'DEFECT_PRONE';
  const probPercent = (prediction.defectProbability * 100).toFixed(1);
  const lowCi = (prediction.confidenceInterval[0] * 100).toFixed(1);
  const highCi = (prediction.confidenceInterval[1] * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Benchmark Research Reference Notice */}
      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-4 flex items-center gap-2.5 text-xs text-amber-950">
        <FlaskConical className="w-5 h-5 text-amber-600 shrink-0" />
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">BENCHMARK / RESEARCH REFERENCE</span>
            <span className="text-[10px] font-mono px-2 py-0.2 rounded font-bold bg-amber-200/80 text-amber-900 border border-amber-300">
              NOT LIVE MODEL PERFORMANCE
            </span>
          </div>
          <p className="text-[11px] text-slate-600 mt-0.5">
            The classifier metrics below represent published empirical baselines from software engineering research literature (PROMISE dataset, Jureczko et al.). 
            They are not the performance of a deployed model.
          </p>
        </div>
      </div>

      {/* Primary Defect Risk Banner */}
      <section className={`bg-white border rounded-lg p-6 shadow-2xs ${
        isHighRisk ? 'border-rose-200' : 'border-emerald-200'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center text-center shrink-0 ${
              isHighRisk 
                ? 'border-rose-500 bg-rose-50 text-rose-950' 
                : 'border-emerald-500 bg-emerald-50 text-emerald-950'
            }`}>
              <span className="text-3xl font-extrabold font-mono tracking-tight tabular-nums">
                {probPercent}%
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Demo Score
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded ${
                  isHighRisk ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  BENCHMARK GROUND TRUTH: {isHighRisk ? 'DEFECT-PRONE' : 'CLEAN'}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-xs text-slate-500 font-mono">
                  Confidence: [{lowCi}% – {highCi}%]
                </span>
              </div>

              <h2 className="text-lg font-bold text-slate-900">
                Machine Learning Defect Classification (Benchmark Reference)
              </h2>

              <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                Evaluated against the empirical software defect repository. The score indicates 
                the likelihood of post-release faults based on commit churn and cyclomatic complexity.
              </p>

              <div className="flex items-center gap-3 text-xs text-slate-500 font-mono pt-1">
                <span>Reference Profile: {prediction.modelName}</span>
                <span>·</span>
                <span>Cut-off: 50%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Model Benchmark Performance Metrics (Validation Table) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Published Literature Baselines (PROMISE Software Defect Repository)
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            Research Reference Only
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[11px] text-slate-500 block">AUC-ROC</span>
            <span className="text-lg font-bold font-mono text-slate-900">{prediction.metrics.aucRoc.toFixed(3)}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[11px] text-slate-500 block">Precision</span>
            <span className="text-lg font-bold font-mono text-slate-900">{prediction.metrics.precision.toFixed(3)}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[11px] text-slate-500 block">Recall</span>
            <span className="text-lg font-bold font-mono text-slate-900">{prediction.metrics.recall.toFixed(3)}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[11px] text-slate-500 block">F1-Score</span>
            <span className="text-lg font-bold font-mono text-slate-900">{prediction.metrics.f1Score.toFixed(3)}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[11px] text-slate-500 block">MCC</span>
            <span className="text-lg font-bold font-mono text-slate-900">{prediction.metrics.mcc.toFixed(3)}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-[11px] text-slate-500 block">Brier Score</span>
            <span className="text-lg font-bold font-mono text-slate-900">{prediction.metrics.brierScore.toFixed(3)}</span>
          </div>
        </div>
      </section>

      {/* Contributing Features Comparison Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Benchmark Target Metric Distributions
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Empirical reference metric comparison for {currentBenchmark.filename}.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/40 text-slate-600 font-medium">
                <th className="py-2.5 px-4">Software Metric</th>
                <th className="py-2.5 px-4 text-right">Target Value</th>
                <th className="py-2.5 px-4 text-right">Clean Baseline</th>
                <th className="py-2.5 px-4 text-right">Defective Baseline</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4">Empirical Interpretation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {prediction.metricsComparison.map((m, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-800">{m.metric}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900 tabular-nums">{m.sampleValue}</td>
                  <td className="py-2.5 px-4 text-right text-slate-600 tabular-nums">{m.cleanBaseline}</td>
                  <td className="py-2.5 px-4 text-right text-slate-600 tabular-nums">{m.defectiveBaseline}</td>
                  <td className="py-2.5 px-4 text-center font-sans">
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-100 text-slate-700">
                      {m.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-sans text-slate-600 text-[11px]">{m.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
