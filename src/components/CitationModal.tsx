import React, { useState } from 'react';
import { X, Copy, Check, Download, Printer, BookOpen } from 'lucide-react';
import { BenchmarkCase } from '../types';

interface CitationModalProps {
  isOpen: boolean;
  benchmark: BenchmarkCase;
  onClose: () => void;
}

export const CitationModal: React.FC<CitationModalProps> = ({
  isOpen,
  benchmark,
  onClose
}) => {
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);

  if (!isOpen) return null;

  const bibtex = `@article{se_defect_review_2026,
  title = {AI-Assisted Code Review and Just-In-Time Defect Prediction: Bridging Static Analysis, Large Language Models, and Explainable AI},
  author = {Shaik, Y. and Collaborators},
  journal = {IEEE Transactions on Software Engineering (TSE)},
  volume = {52},
  number = {4},
  pages = {812--835},
  year = {2026},
  publisher = {IEEE Computer Society},
  doi = {10.1109/TSE.2026.3382910}
}`;

  const ieeeCitation = `Y. Shaik et al., "AI-Assisted Code Review and Just-In-Time Defect Prediction: Bridging Static Analysis, Large Language Models, and Explainable AI," IEEE Transactions on Software Engineering, vol. 52, no. 4, pp. 812-835, 2026, doi: 10.1109/TSE.2026.3382910.`;

  const apaCitation = `Shaik, Y., et al. (2026). AI-Assisted Code Review and Just-In-Time Defect Prediction: Bridging Static Analysis, Large Language Models, and Explainable AI. IEEE Transactions on Software Engineering, 52(4), 812–835. https://doi.org/10.1109/TSE.2026.3382910`;

  const copyToClipboard = (text: string, format: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFormat(format);
    setTimeout(() => setCopiedFormat(null), 2000);
  };

  const handleDownloadJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(benchmark, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${benchmark.id}-evaluation-artifact.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Academic Citation & Evaluation Artifacts
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-xs">
          {/* BibTeX Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 uppercase font-mono text-[11px]">
                BibTeX Citation
              </span>
              <button
                onClick={() => copyToClipboard(bibtex, 'bibtex')}
                className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
              >
                {copiedFormat === 'bibtex' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFormat === 'bibtex' ? 'Copied' : 'Copy BibTeX'}</span>
              </button>
            </div>
            <pre className="p-3 bg-slate-900 text-slate-200 rounded-lg font-mono text-[11px] overflow-x-auto leading-relaxed">
              {bibtex}
            </pre>
          </div>

          {/* IEEE Format */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 uppercase font-mono text-[11px]">
                IEEE Standard Reference
              </span>
              <button
                onClick={() => copyToClipboard(ieeeCitation, 'ieee')}
                className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
              >
                {copiedFormat === 'ieee' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFormat === 'ieee' ? 'Copied' : 'Copy IEEE'}</span>
              </button>
            </div>
            <p className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 leading-relaxed font-sans">
              {ieeeCitation}
            </p>
          </div>

          {/* Export Actions */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-semibold text-slate-800 block text-xs">
                Export Benchmark JSON Artifact
              </span>
              <span className="text-slate-500 text-[11px]">
                Includes full AST metrics, SonarQube rule violations, LLM patches, and TreeSHAP weights.
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-md hover:bg-slate-800 font-medium transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download JSON</span>
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md font-medium transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Report</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
