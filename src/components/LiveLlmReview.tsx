import { Sparkles } from 'lucide-react';
import { StatusBadge } from './WorkspaceMetrics';
import { SourceExcerpt } from './SourceExcerpt';
import type { LiveAnalysisResult } from '../types';

interface LiveLlmReviewProps {
  result: LiveAnalysisResult | null;
  readiness?: string;
  loading?: boolean;
  source?: string;
}

export function LiveLlmReview({ result, readiness, loading, source }: LiveLlmReviewProps) {
  const status = result?.services_status.llm_review ?? readiness;
  const review = status === 'completed' ? result?.llmReview : null;
  const sourceLines = source?.split(/\r?\n/);
  let message = 'Submit a file to request a Gemini review.';
  if (status === 'unconfigured') {
    message = 'Gemini is unconfigured. Set GEMINI_API_KEY on the FastAPI server and restart it.';
  } else if (status === 'restricted') {
    message = 'Gemini is available to approved reviewers on this deployment.';
  } else if (status === 'skipped') {
    message = 'Gemini was left off for this review.';
  } else if (status === 'failed' || status === 'rate_limited' || status === 'output_limited') {
    message = result?.llm_error || 'Gemini could not complete this review.';
  } else if (result && !review) {
    message = 'This analysis returned no Gemini review.';
  }

  return (
    <section aria-label="Gemini code review" className="panel">
      <div className="section-head flex-wrap">
        <h2 className="flex items-center gap-2"><Sparkles aria-hidden="true" size={17} /> Gemini code review</h2>
        {status && !loading && <StatusBadge state={status} />}
      </div>
      <div className="inset">
        {loading ? <p role="status">Waiting for analysis results…</p> : review ? (
          <>
            <small>{review.reviewerModel} · {review.latencySeconds.toFixed(2)} s · {review.findings.length} {review.findings.length === 1 ? 'finding' : 'findings'}</small>
            <p className="whitespace-pre-wrap">{review.executiveSummary}</p>
            {review.findings.length === 0 && <p>Gemini reported no findings for this file.</p>}
            {review.findings.map((finding, index) => {
              const [start, end] = finding.lines;
              return (
                <article key={index} className="rounded-lg border border-slate-200 p-4 space-y-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge state={finding.severity}/>
                    <h3 className="font-semibold break-words">{finding.title}</h3>
                    {start && <small>{end && end !== start ? `Lines ${start}–${end}` : `Line ${start}`}</small>}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold">Cause and impact</h4>
                    <p className="mt-1 whitespace-pre-wrap">{finding.rootCause}</p>
                  </div>
                  <div className="rounded border border-slate-100 bg-slate-50 p-3">
                    <h4 className="text-xs font-semibold">Suggested correction</h4>
                    <p className="mt-1 whitespace-pre-wrap">{finding.recommendation}</p>
                  </div>
                  {start && <SourceExcerpt lines={sourceLines} start={start} end={end} />}
                </article>
              );
            })}
          </>
        ) : (
          <p role="status">{message}</p>
        )}
      </div>
    </section>
  );
}
