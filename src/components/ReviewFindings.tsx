import { useState } from 'react';
import { SearchCode, ArrowRight, ScanLine, Clock } from 'lucide-react';
import type { HourlyReviewLimit } from '../services/api';
import type { LiveAnalysisResult } from '../types';
import { LiveDefectPrediction } from './LiveDefectPrediction';
import { LiveExplanationPanel } from './LiveExplanationPanel';
import { LiveLlmReview } from './LiveLlmReview';
import { SourceExcerpt } from './SourceExcerpt';
import { ReviewTimestamp } from './ReviewTimestamp';
import { StatusBadge } from './WorkspaceMetrics';

interface Props {
  result: LiveAnalysisResult | null;
  source?: string;
  loading?: boolean;
  error?: string | null;
  limit?: HourlyReviewLimit;
  readiness?: string;
  staticOnly?: boolean;
  onEditor: () => void;
}
function HourlyLimitNotice({ limit, onEditor }: { limit: HourlyReviewLimit; onEditor: () => void }) {
  // Round up so the displayed minute is never earlier than the server's retry time.
  const nextMinute = new Date(Math.ceil(Date.parse(limit.retryAt) / 60_000) * 60_000);
  const sameDay = nextMinute.toDateString() === new Date().toDateString();
  const retryLabel = new Intl.DateTimeFormat(undefined, {
    timeStyle: 'short',
    dateStyle: sameDay ? undefined : 'medium',
  }).format(nextMinute);

  return <section className="panel empty" role="status">
    <Clock aria-hidden="true" />
    <h2>Hourly review limit reached</h2>
    <p>{limit.scope === 'account'
      ? 'Your account has used its live reviews for the past hour.'
      : 'The workspace has reached its shared limit for live reviews in the past hour.'}</p>
    <p>Try again at or after <strong><time dateTime={limit.retryAt}>{retryLabel}</time></strong> (your local time).</p>
    <button className="secondary" onClick={onEditor}>Back to editor <ArrowRight size={14} /></button>
  </section>;
}

function StaticFindings({ result, source, showSonar }: {
  result: LiveAnalysisResult;
  source?: string;
  showSonar: boolean;
}) {
  const [selected, setSelected] = useState(0);
  const scan = result.static_analysis;
  const boundary = result.boundary_findings ?? [];
  const sonar = showSonar ? result.sonarqube : null;
  const findings = [
    ...boundary.map(f=>({source:'Boundary check', title:f.message, severity:f.severity, start:f.line, end:f.end_line, explanation:null, fix:null, rule:f.rule})),
    ...(scan?.findings.map(f=>({source:scan.engine, title:f.message, severity:f.severity, start:f.line, end:f.end_line, explanation:null, fix:null, rule:f.rule})) ?? []),
    ...(sonar?.issues ?? []).map(f=>({source:'SonarQube', title:f.title, severity:f.severity, start:f.line, end:f.endLine, explanation:f.description, fix:f.remediationNote, rule:f.ruleId}))
  ];
  const finding = findings[selected];
  const lines = source?.split(/\r?\n/);
  return <section className="panel" aria-label="Static analysis findings">
    <div className="section-head">
      <h2>{showSonar ? 'Static analysis' : 'Findings'}</h2><ScanLine size={17} aria-hidden="true" />
    </div>
    <div className="inset border-b border-slate-100 py-3">
      <div className="outcomes">
        {scan && <span>{scan.engine} <StatusBadge state={scan.status} />{scan.status === 'completed' && <b>{scan.findings.length} {scan.findings.length === 1 ? 'finding' : 'findings'}</b>}</span>}
        {boundary.length > 0 && <span>Boundary check <b>{boundary.length} {boundary.length === 1 ? 'finding' : 'findings'}</b></span>}
        {sonar && <span>SonarQube <b>{sonar.issues.length} {sonar.issues.length === 1 ? 'issue' : 'issues'}</b></span>}
        {!scan && !sonar && !boundary.length && <span>No saved static analysis</span>}
      </div>
      {scan?.message && <p role="status">{scan.message}</p>}
    </div>
    {finding ? <div className="findings-grid">
      <div className="finding-list">{findings.map((entry, index) => (
        <button key={index} aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <small>{entry.source} <StatusBadge state={entry.severity} /></small><strong>{entry.title}</strong>
        </button>
      ))}</div>
      <article className="finding-detail">
        <span className="kicker">{finding.source} / {finding.severity}</span>
        <h3 className="text-lg font-semibold">{finding.title}</h3>
        {(finding.rule || finding.start) && <p>
          {finding.rule && <>Rule <code>{finding.rule}</code></>}
          {finding.rule && finding.start && ' · '}
          {finding.start && (finding.end && finding.end !== finding.start ? `Lines ${finding.start}–${finding.end}` : `Line ${finding.start}`)}
        </p>}
        {finding.explanation && <p>{finding.explanation}</p>}
        {finding.fix && <><h4 className="font-semibold">Suggested correction</h4><p>{finding.fix}</p></>}
        {finding.start && <SourceExcerpt key={selected} lines={lines} start={finding.start} end={finding.end ?? undefined} />}
      </article>
    </div> : <div className="empty"><strong>{sonar || scan?.status === 'completed' ? 'No findings returned' : 'No results available'}</strong></div>}
    {sonar && <div className="inset border-t border-slate-100">
      <div className="flex items-center justify-between gap-3"><h3>SonarQube quality gate</h3><StatusBadge state={sonar.qualityGateStatus} /></div>
      <dl className="quality-metrics">{[['Bugs', sonar.bugsCount], ['Vulnerabilities', sonar.vulnerabilitiesCount], ['Code smells', sonar.codeSmellsCount]].map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}</dl>
    </div>}
    {showSonar && result.sonarqube_error && <details className="inset"><summary>SonarQube scan failed</summary><p>{result.sonarqube_error}</p></details>}
  </section>;
}

export function ReviewFindings({ result, source, loading, error, limit, readiness, onEditor, staticOnly = false }: Props) {
  return <div className="work-page">
    <div className="heading"><div><h1>{staticOnly ? 'Static analysis' : 'Analysis results'}</h1><p>{result?.filename || 'Findings from your submitted source.'}</p></div></div>
    {limit ? <HourlyLimitNotice limit={limit} onEditor={onEditor} /> : loading || error || !result ? (
      <section className="panel empty" role="status">
        <SearchCode aria-hidden="true" />
        <strong>{loading ? 'Review in progress' : error ? 'Submission failed' : 'No review selected'}</strong>
        <p>{error || (loading ? 'Waiting for the configured analysis services.' : 'Run an analysis to inspect its findings.')}</p>
        {!result && !loading && readiness === 'unconfigured' && <p>Gemini needs a backend API key.</p>}
        {!loading && <button className="secondary" onClick={onEditor}>Open editor <ArrowRight size={14} /></button>}
      </section>
    ) : <>
      <StaticFindings result={result} source={source} showSonar={!staticOnly} />
      {!staticOnly && <>
        <LiveLlmReview result={result} source={source} readiness={readiness} />
        <LiveDefectPrediction prediction={result.defectPrediction} error={result.defect_prediction_error} />
        <LiveExplanationPanel result={result} />
      </>}
      <details className="panel inset"><summary>Submission details</summary>
        <p>{result.analysis_id} · <ReviewTimestamp timestamp={result.timestamp} localTimestamp={result.local_timestamp} timeZone={result.time_zone} /> · {result.language} · {result.lines_of_code} lines</p>
      </details>
    </>}
  </div>;
}
