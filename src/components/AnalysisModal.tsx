import { useState } from 'react';

interface AnalysisModalProps {
  analysisMode: 'live_fastapi' | 'benchmark_demo';
  llmReadiness?: string;
  onComplete: (includeGemini: boolean) => void;
  onCancel: () => void;
}

export function AnalysisModal({analysisMode, llmReadiness, onComplete, onCancel}: AnalysisModalProps) {
  const [includeGemini, setIncludeGemini] = useState(false);
  const live = analysisMode === 'live_fastapi';
  const canUseGemini = live && llmReadiness === 'configured';
  return <div className="modal-veil" onKeyDown={event => { if (event.key === 'Escape') onCancel(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="panel confirm">
      <h2 id="confirm-title">{live ? 'Submit for analysis?' : 'Open benchmark results?'}</h2>
      <p>{live ? 'The Studio will scan the submitted file.' : 'View the stored findings and explanations for this benchmark case.'}</p>
      {canUseGemini && <p>
        <label>
          <input type="checkbox" checked={includeGemini} onChange={event => setIncludeGemini(event.target.checked)} />
          {' '}Include Gemini review
        </label>
        <br />
        <small>Gemini sends this file to Google. With the free tier, use only nonconfidential code without personal information or secrets.</small>
      </p>}
      <div>
        <button autoFocus className="secondary" onClick={onCancel}>Cancel</button>
        <button className="primary" onClick={() => onComplete(canUseGemini && includeGemini)}>
          {live ? 'Run Analysis' : 'View benchmark'}
        </button>
      </div>
    </section>
  </div>;
}
