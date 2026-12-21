import { Activity } from 'lucide-react';
import { RiskMeter, StatusBadge } from './WorkspaceMetrics';
import type { LiveDefectPrediction as Prediction } from '../types';

const featureLabels: Record<string, string> = {
  linesOfCode: 'Code lines',
  blankLines: 'Blank lines',
  commentLines: 'Lines with comments',
  branches: 'Branch markers',
  loops: 'Loop markers',
  methods: 'Method declarations',
  maxBraceDepth: 'Maximum brace depth',
  exceptionHandlers: 'Catch handlers',
  numericLiterals: 'Numeric literals',
  nestingDepth: 'Nesting depth',
  imports: 'Imports or includes',
  typeDeclarations: 'Type declarations',
  averageLineLength: 'Average line length',
  maximumLineLength: 'Maximum line length',
  sonarCyclomaticComplexity: 'SonarQube cyclomatic complexity',
  rocAuc: 'ROC AUC',
  averagePrecision: 'Average precision',
  brierScore: 'Brier score (lower is better)',
  precision: 'Precision',
  recall: 'Recall',
  f1: 'F1',
};

function FeatureValues({values, digits}: {values: Record<string, number>; digits?: number}) {
  return <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
    {Object.entries(values).map(([name, value]) => (
      <div key={name}><dt className="text-sm text-slate-400">{featureLabels[name] ?? name}</dt><dd className="font-mono">{digits == null ? value : value.toFixed(digits)}</dd></div>
    ))}
  </dl>;
}

interface Props {
  prediction?: Prediction | null;
  error?: string | null;
  loading?: boolean;
}

export function LiveDefectPrediction({prediction, error, loading}: Props) {
  const percent = (value: number) => new Intl.NumberFormat(undefined, {
    style: 'percent', maximumFractionDigits: 2
  }).format(value);
  const score = prediction?.defectProbability;
  const threshold = prediction?.decisionThreshold;
  const state = prediction?.status ?? (prediction?.datasetStatus === 'development_baseline'
    ? 'development_baseline' : prediction?.integrationStatus);
  const sourceFeatures = prediction?.sourceFeatures ?? {};
  return (
    <section className="panel inset" aria-label="ML defect prediction">
      <h2 className="flex items-center gap-2"><Activity size={16} /> ML defect prediction</h2>
      {loading ? <p role="status">Waiting for the analysis result.</p> : prediction ? (
        <>
          {state && <StatusBadge state={state}/>}
          {prediction.language && <p>Language · {prediction.language}</p>}
          <p>Dataset · {prediction.datasetName ?? prediction.trainedDataset ?? 'Unavailable'}</p>
          {prediction.modelName && <p>Model · {prediction.modelName}
            {prediction.modelVersion && !prediction.modelName.endsWith(` ${prediction.modelVersion}`) && ` (${prediction.modelVersion})`}
            {prediction.trainingRows != null && ` · ${prediction.trainingRows} training samples`}</p>}
          {score != null && threshold != null ? <>
            <div className="outcomes risk-score">
              <strong>{percent(score)} predicted risk</strong>
              {prediction.classification && <span>{prediction.classification === 'DEFECT_PRONE' ? 'Defect-prone' : 'Below risk threshold'}</span>}
            </div>
            <RiskMeter value={score} threshold={threshold}/>
            <p>A score of {percent(threshold)} or higher is classified as defect-prone. This file-level estimate cannot confirm an individual bug or prove the code is correct.</p>
          </> : <p role="status">{prediction.errorMessage ?? error ?? 'No model score is available.'}</p>}
          {prediction.datasetStatus === 'development_baseline' && (
            <p><strong>Development baseline.</strong> This model was trained on handwritten Java examples. Its scores are illustrative and have no held-out academic evaluation.</p>
          )}
          {prediction.datasetStatus === 'labeled_dataset' && <p>Use this score to prioritize review. The training labels reflect recorded post-release bug fixes in Java projects.</p>}
          {!!Object.keys(prediction.features).length && <details>
            <summary>Features used by the model</summary>
            <FeatureValues values={prediction.features}/>
          </details>}
          {!!Object.keys(sourceFeatures).length && <details>
            <summary>Source diagnostics</summary>
            <FeatureValues values={sourceFeatures}/>
          </details>}
          {prediction.metrics && !!Object.keys(prediction.metrics).length && <details>
            <summary>Held-out project evaluation</summary>
            {prediction.evaluation && <p>{prediction.evaluation.testRows.toLocaleString()} file observations from {prediction.evaluation.testProjects.join(', ')}. Precision, recall and F1 use a {percent(prediction.evaluation.threshold)} cutoff.</p>}
            <FeatureValues values={prediction.metrics} digits={3}/>
          </details>}
          <p>SonarQube cyclomatic complexity (context only) · {prediction.sonarCyclomaticComplexity ?? 'Unavailable'}</p>
          {!!prediction.unavailableFeatures?.length && <p>Unavailable features · {prediction.unavailableFeatures.map(name => featureLabels[name] ?? name).join(', ')}</p>}
        </>
      ) : <p role="status">{error || 'Run a live Java analysis to see the model score.'}</p>}
    </section>
  );
}
