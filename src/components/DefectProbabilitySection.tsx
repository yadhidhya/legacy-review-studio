import React from 'react';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Sliders, 
  HelpCircle, 
  BarChart2, 
  Database, 
  ArrowRight, 
  ArrowDown,
  TrendingUp, 
  Info,
  Clock,
  FlaskConical,
  CircleDot
} from 'lucide-react';
import { DefectPredictionResult } from '../types';

interface DefectProbabilitySectionProps {
  data: DefectPredictionResult;
  analysisMode?: 'live_fastapi' | 'benchmark_demo';
  liveDefectData?: DefectPredictionResult | null;
  isLoading?: boolean;
}

export const DefectProbabilitySection: React.FC<DefectProbabilitySectionProps> = ({
  data,
  analysisMode = 'live_fastapi',
  liveDefectData,
  isLoading = false
}) => {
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
                {isDefectProne ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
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
              Machine learning defect prediction is not yet implemented. The application does not invent fabricated defect probability scores, false accuracy claims, or synthetic ROC metrics.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Planned Pipeline Architecture:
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

  // BENCHMARK DEMO MODE
  const isDefectProne = data.classification === 'DEFECT_PRONE';
  const probPercent = (data.defectProbability * 100).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-4 flex items-center gap-2.5 text-xs text-amber-950">
        <FlaskConical className="w-5 h-5 text-amber-600 shrink-0" />
        <div>
          <span className="font-bold">BENCHMARK / RESEARCH REFERENCE</span>
          <p className="text-[11px] text-slate-600 mt-0.5">
            Empirical baseline probability metrics from research dataset.
          </p>
        </div>
      </div>

      <div className="p-5 rounded-lg border bg-white shadow-2xs">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full border-4 flex flex-col items-center justify-center text-center font-mono">
            <span className="text-xl font-bold">{probPercent}%</span>
            <span className="text-[10px] text-slate-500 uppercase">Demo</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Benchmark Reference Classification</h3>
            <span className="text-xs font-mono text-slate-500 block">Dataset: {data.trainedDataset}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
