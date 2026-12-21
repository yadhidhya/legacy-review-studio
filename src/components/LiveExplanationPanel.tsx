import type { LiveAnalysisResult } from '../types';
import { StatusBadge } from './WorkspaceMetrics';

export function LiveExplanationPanel({result, loading}: {result?: LiveAnalysisResult | null; loading?: boolean}) {
  const data = result?.explainability;
  const max = Math.max(...(data?.contributions ?? []).map(row => Math.abs(row.shapValue)), 0);
  const labels = (keys: string[]) => keys.map(key => data?.contributions.find(row => row.feature === key)?.label).join(', ') || 'None';
  return <section className="panel inset space-y-3" aria-label="SHAP Explainability">
    <h2>SHAP Explainability</h2>
    {loading ? <p role="status">Waiting for the analysis result.</p> : data?.status !== 'completed' ?
      <p role="status">{data ? data.status.replaceAll('_', ' ') + ' · ' : ''}
        {data?.errorMessage || (result ? 'Explanation unavailable for this analysis.' : 'Run a live Java analysis to explain its prediction.')}</p> : <>
      <p><StatusBadge state={data.status}/> {data.explainerName} · {data.modelName}</p>
      <p>{data.datasetStatus === 'development_baseline' ? 'Development baseline · Trained on handwritten Java examples.' : data.datasetStatus}</p>
      <p className="shap-equation">Reference score <strong>{data.baseValue?.toFixed(3)}</strong> → file score <strong>{data.predictedValue?.toFixed(3)}</strong> log-odds
        {data.defectProbability != null && ' (' + (data.defectProbability * 100).toFixed(2) + '% predicted risk)'}</p>
      <p>Positive contributions raise the score from its reference value. Negative contributions lower it.</p>
      <div><p>Largest increases · {labels(data.topPositiveContributors)}</p>
        <p>Largest decreases · {labels(data.topNegativeContributors)}</p></div>
      <ul className="space-y-2">{data.contributions.map(row => <li key={row.feature} title={row.explanation}>
        <div className="flex justify-between gap-2"><span>{row.label} · {row.value}</span>
          <span className="font-mono">{row.shapValue > 0 ? '+' : ''}{row.shapValue.toFixed(3)}</span></div>
        <div className="relative h-2 rounded bg-slate-700" aria-hidden="true">
          <div className="absolute left-1/2 h-full border-l border-slate-400"/>
          <div className={'absolute h-full rounded ' + (row.shapValue < 0 ? 'right-1/2 bg-teal-400' : 'left-1/2 bg-amber-400')}
            style={{width: (max ? 50 * Math.abs(row.shapValue) / max : 0) + '%'}}/>
        </div>
      </li>)}</ul>
      <p>SonarQube cyclomatic complexity (context only) · {result?.defectPrediction?.sonarCyclomaticComplexity ?? 'Unavailable'}</p>
      {data.limitations.map(line => <p key={line}>{line}</p>)}
    </>}
  </section>;
}
