import React from 'react';
import { X, BookOpen, Layers, ShieldCheck, Cpu, Sparkles, Network } from 'lucide-react';

interface MethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MethodologyModal: React.FC<MethodologyModalProps> = ({
  isOpen,
  onClose
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Research Methodology & Theoretical Architecture
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                Empirical Software Engineering Framework (IEEE TSE / ACM TOSEM)
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-xs text-slate-700 leading-relaxed">
          {/* Abstract */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <h4 className="font-bold text-slate-900 mb-1 text-xs">
              Scientific Overview
            </h4>
            <p className="text-slate-600">
              Modern software quality assurance frequently suffers from siloed tools: static analyzers report hundreds of rule alerts with high false-positive rates; machine-learning defect prediction models output black-box probabilities without actionable explanations; and large language models (LLMs) hallucinate or lack deterministic coverage. This platform presents a triangulated architecture combining static rule validation, probabilistic defect classifiers, semantic LLM review, and axiomatic game-theoretic explainability (SHAP).
            </p>
          </div>

          {/* 4 Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h5 className="font-bold text-slate-900 text-xs">
                  1. Static Rule Analysis (SonarQube)
                </h5>
              </div>
              <p className="text-slate-600 text-[11px]">
                Deterministic Abstract Syntax Tree (AST) pattern matching. Enforces ISO/IEC 5055 software quality standards, detects common vulnerability enumerations (CWE), and calculates cyclomatic and cognitive complexity metrics.
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-indigo-600" />
                <h5 className="font-bold text-slate-900 text-xs">
                  2. JIT Defect Prediction (Machine Learning)
                </h5>
              </div>
              <p className="text-slate-600 text-[11px]">
                Statistical classification trained on benchmark repositories (PROMISE, NASA MDP, CodeXGLUE). Computes empirical defect probability based on Halstead effort, code churn entropy, and structural coupling metrics.
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <h5 className="font-bold text-slate-900 text-xs">
                  3. Semantic LLM Code Review
                </h5>
              </div>
              <p className="text-slate-600 text-[11px]">
                High-capacity code models (DeepSeek-Coder, Claude 3.5, CodeLlama) analyze deep runtime semantic invariants, time-of-check to time-of-use (TOCTOU) concurrency hazards, and synthesize actionable, verified patch diffs.
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Network className="w-4 h-4 text-rose-600" />
                <h5 className="font-bold text-slate-900 text-xs">
                  4. Explainable AI (TreeSHAP & Saliency)
                </h5>
              </div>
              <p className="text-slate-600 text-[11px]">
                Shapley Additive exPlanations (SHAP) allocate fair marginal contributions $\phi_i$ to each software metric. Coupled with token attention saliency, engineers can trace exact model decisions back to specific lines of code.
              </p>
            </div>
          </div>

          {/* Mathematical Grounding */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-2">
            <h5 className="font-bold text-slate-900 text-xs">
              Axiomatic Foundation of Shapley Feature Importance
            </h5>
            <p className="text-slate-600 text-[11px]">
              The unique additive feature attribution method satisfying Efficiency, Symmetry, Dummy, and Additivity:
            </p>
            <div className="p-3 bg-slate-900 text-emerald-400 font-mono text-xs rounded text-center overflow-x-auto tracking-wide">
              φ_i(f, x) = ∑ [|S|!(|F| - |S| - 1)! / |F|!] · [f_x(S ∪ {'{'}i{'}'}) - f_x(S)]
            </div>
            <p className="text-slate-500 text-[10px] text-center font-mono">
              Where F is the total feature set, S is a subset excluding feature i, and f_x(S) is conditional expectation.
            </p>
          </div>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
