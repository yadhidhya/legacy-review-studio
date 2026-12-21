import { useState } from 'react';
import { BookOpen, Copy, Download, ExternalLink, X } from 'lucide-react';
import type { BenchmarkCase } from '../types';

interface CitationModalProps {
  isOpen: boolean;
  benchmark?: BenchmarkCase;
  onClose: () => void;
}

const references = [
  {
    id: 'line-dp',
    label: 'LINE-DP dataset paper',
    role: 'The project uses the file-level portion of the LINE-DP dataset to train and evaluate its Java classifier.',
    url: 'https://doi.org/10.1109/TSE.2020.3023177',
    resource: {
      label: 'File-level dataset at the training revision',
      url: 'https://github.com/awsm-research/line-level-defect-prediction/tree/17a0f1c23218df9350983cf1193bc433cedaefe7/Dataset/File-level',
    },
    citation: 'S. Wattanakriengkrai, P. Thongtanunam, C. Tantithamthavorn, H. Hata, and K. Matsumoto, “Predicting Defective Lines Using a Model-Agnostic Technique,” IEEE Transactions on Software Engineering, vol. 48, no. 5, pp. 1480–1496, May 2022. doi: 10.1109/TSE.2020.3023177.',
    bibtex: `@article{wattanakriengkrai2022linedp,
  author = {Wattanakriengkrai, Supatsara and Thongtanunam, Patanamon and Tantithamthavorn, Chakkrit and Hata, Hideaki and Matsumoto, Kenichi},
  title = {Predicting Defective Lines Using a Model-Agnostic Technique},
  journal = {IEEE Transactions on Software Engineering},
  year = {2022},
  volume = {48},
  number = {5},
  pages = {1480--1496},
  doi = {10.1109/TSE.2020.3023177}
}`,
  },
  {
    id: 'shap',
    label: 'SHAP method paper',
    role: 'The project uses SHAP LinearExplainer to explain its Java model scores at file level.',
    url: 'https://papers.nips.cc/paper_files/paper/2017/hash/8a20a8621978632d76c43dfd28b67767-Abstract.html',
    resource: {
      label: 'LinearExplainer documentation',
      url: 'https://shap.readthedocs.io/en/latest/generated/shap.LinearExplainer.html',
    },
    citation: 'S. M. Lundberg and S.-I. Lee, “A Unified Approach to Interpreting Model Predictions,” Advances in Neural Information Processing Systems, vol. 30, 2017.',
    bibtex: `@inproceedings{lundberg2017shap,
  author = {Lundberg, Scott M. and Lee, Su-In},
  title = {A Unified Approach to Interpreting Model Predictions},
  booktitle = {Advances in Neural Information Processing Systems},
  volume = {30},
  year = {2017}
}`,
  },
];

function CitationContent({ benchmark }: Pick<CitationModalProps, 'benchmark'>) {
  const [copyMessage, setCopyMessage] = useState('');

  async function copyReference(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage(`Copied ${label}.`);
    } catch {
      setCopyMessage('The clipboard is unavailable. Select the reference text to copy it manually.');
    }
  }

  const demoJson = benchmark
    ? 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(benchmark, null, 2))
    : undefined;

  return (
    <div className="p-5 space-y-4 text-sm leading-relaxed">
      <p>Use these references to credit the dataset and explanation method used in Legacy Review Studio.</p>
      {references.map(reference => (
        <section key={reference.id} className="panel space-y-3 p-4" aria-label={reference.label}>
          <h3 className="font-semibold">{reference.label}</h3>
          <p>{reference.role}</p>
          <p className="[overflow-wrap:anywhere]">{reference.citation}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <a className="link" href={reference.url} target="_blank" rel="noopener noreferrer">
              View paper <ExternalLink size={14} aria-hidden="true" />
            </a>
            <a className="link" href={reference.resource.url} target="_blank" rel="noopener noreferrer">
              {reference.resource.label} <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
          <details>
            <summary className="cursor-pointer">BibTeX</summary>
            <pre className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-xs">{reference.bibtex}</pre>
          </details>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="secondary" onClick={() => void copyReference(reference.citation, `${reference.label} citation`)}>
              <Copy size={14} aria-hidden="true" /> Copy IEEE
            </button>
            <button type="button" className="secondary" onClick={() => void copyReference(reference.bibtex, `${reference.label} BibTeX`)}>
              <Copy size={14} aria-hidden="true" /> Copy BibTeX
            </button>
          </div>
        </section>
      ))}
      {copyMessage && <p role="status">{copyMessage}</p>}
      {benchmark && (
        <section className="panel space-y-2 p-4">
          <h3 className="font-semibold">Benchmark Demo export</h3>
          <p>Download the selected prewritten example as JSON. The file contains sample data for the interface.</p>
          <a href={demoJson} download={`${benchmark.id}-benchmark-demo.json`} className="secondary w-fit">
            <Download size={14} aria-hidden="true" /> Download demo JSON
          </a>
        </section>
      )}
    </div>
  );
}

export function CitationModal({ isOpen, benchmark, onClose }: CitationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="citation-title"
        onKeyDown={event => { if (event.key === 'Escape') onClose(); }}
        className="panel w-full max-w-2xl max-h-[90dvh] overflow-y-auto shadow-2xl"
      >
        <div className="section-head flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen size={20} aria-hidden="true" />
            <h2 id="citation-title">Research references</h2>
          </div>
          <button type="button" autoFocus className="secondary" aria-label="Close references" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <CitationContent benchmark={benchmark} />
      </section>
    </div>
  );
}
