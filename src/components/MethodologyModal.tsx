import { BookOpen, Cpu, Network, ShieldCheck, Sparkles, X } from 'lucide-react';

interface MethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const stages = [
  {
    Icon: ShieldCheck,
    title: 'Static analysis',
    description: 'The hosted workspace scans one file at a time. It uses PMD for Java, Ruff for Python, Biome for JavaScript and TypeScript, Revive for Go, and targeted ast-grep rules for C, C++ and Rust. After a successful Java scan, a separate rule checks some documented integer discount thresholds. SonarQube remains available for optional local or server setups.',
  },
  {
    Icon: Sparkles,
    title: 'Gemini code review',
    description: 'Eligible users can choose to send a file to Google Gemini. The backend validates the structured response and checks its line references. Results can include a summary, severity, source lines, an explanation and a suggested correction. Test suggested fixes against the intended behavior.',
  },
  {
    Icon: Cpu,
    title: 'Java defect prediction',
    description: 'A logistic regression model trained on the LINE-DP Java file-level dataset scores nine source measurements, including code lines, branches and nesting depth. Evaluation uses held-out projects. The score helps prioritize review, and a low score can coexist with a real defect. The other supported languages can still use static analysis and eligible Gemini review.',
  },
  {
    Icon: Network,
    title: 'Linear SHAP explanations',
    description: 'For a completed Java prediction, SHAP LinearExplainer shows how each input moved the score from a reference based on training feature averages. The contributions add up in log-odds, the scale used before conversion to a probability. They explain the model at file level.',
  },
];

export function MethodologyModal({ isOpen, onClose }: MethodologyModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="methodology-title"
        onKeyDown={event => { if (event.key === 'Escape') onClose(); }}
        className="panel w-full max-w-3xl max-h-[90dvh] overflow-y-auto shadow-2xl"
      >
        <div className="section-head flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen size={20} aria-hidden="true" />
            <h2 id="methodology-title">Review methodology</h2>
          </div>
          <button type="button" autoFocus className="secondary" aria-label="Close methodology" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm leading-relaxed">
          <p>Legacy Review Studio brings together four kinds of evidence for a single uploaded or pasted file.</p>
          <div className="grid gap-3 md:grid-cols-2">
            {stages.map(({ Icon, title, description }) => (
              <section key={title} className="panel space-y-2 p-4">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Icon size={17} aria-hidden="true" /> {title}
                </h3>
                <p>{description}</p>
              </section>
            ))}
          </div>
          <p><strong>Live API</strong> shows the checks that ran for your submission. <strong>Benchmark Demo</strong> shows prewritten examples for exploring the interface.</p>
        </div>
      </section>
    </div>
  );
}
