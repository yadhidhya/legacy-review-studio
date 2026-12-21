"""Train the Java release model from the pinned LINE-DP file-level artifact."""

import argparse
import csv
import hashlib
import io
import json
import zipfile
from collections import Counter
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

import numpy as np
import sklearn
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (average_precision_score, brier_score_loss, confusion_matrix,
                             f1_score, precision_recall_curve, precision_score, recall_score, roc_auc_score)
from sklearn.model_selection import GroupKFold, GroupShuffleSplit
from sklearn.preprocessing import StandardScaler

from services.prediction_service import (
    FEATURE_NAMES, JAVA_RELEASE_MODEL_PATH, ModelArtifact, ModelEvaluation, extract_java_features,
)
from train_defect_model import write_artifact


REVISION = "17a0f1c23218df9350983cf1193bc433cedaefe7"
ARCHIVE_SHA256 = "0bd9f96a5f82f276cf24a6ca5bc30bf2980acdac8f378d24ab5087b0709a5333"
ARCHIVE_URL = f"https://codeload.github.com/awsm-research/line-level-defect-prediction/zip/{REVISION}"
ARCHIVE_PATH = Path(__file__).parent / "data/line_dp_17a0f1c.zip"
REPORT_PATH = JAVA_RELEASE_MODEL_PATH.with_name("defect_model_v2_evaluation.json")
SEED = 42
REFERENCE_THRESHOLD = 0.5
MAX_SOURCE_CHARS = 500_000  # Same input limit as AnalyzeRequest.


@dataclass(frozen=True)
class FileObservation:
    project: str
    source_hash: str
    label: int


def extract_dataset(archive: Path):
    with archive.open("rb") as source:
        archive_hash = hashlib.file_digest(source, "sha256").hexdigest()
    if archive_hash != ARCHIVE_SHA256:
        raise ValueError("LINE-DP archive checksum mismatch; use the pinned release archive.")
    csv.field_size_limit(8 * MAX_SOURCE_CHARS)
    observations = []
    vectors = {}
    hash_projects = {}
    seen = set()
    counts = Counter()
    suffix = "_ground-truth-files_dataset.csv"
    with zipfile.ZipFile(archive) as bundle:
        names = sorted(name for name in bundle.namelist() if "/File-level/" in name and name.endswith(suffix))
        if len(names) != 32:
            raise ValueError("Expected 32 file-level releases in the LINE-DP archive.")
        for name in names:
            project = PurePosixPath(name).name.split("-", 1)[0]
            with io.TextIOWrapper(bundle.open(name), encoding="utf-8-sig", errors="surrogateescape", newline="") as member:
                reader = csv.DictReader(member)
                if reader.fieldnames != ["File", "Bug", "SRC"]:
                    raise ValueError("Unexpected LINE-DP file-level columns.")
                for record in reader:
                    counts["inputRows"] += 1
                    filename, label, source = record["File"], record["Bug"], record["SRC"]
                    if label not in {"true", "false"} or None in record or source is None:
                        raise ValueError("Unexpected LINE-DP label or malformed record.")
                    if not filename.lower().endswith(".java") or not source.strip() or len(source) > MAX_SOURCE_CHARS:
                        counts["outOfScopeRows"] += 1
                        continue
                    try:
                        source = source.replace("\r\n", "\n").replace("\r", "\n")
                        fingerprint = hashlib.sha256(source.encode("utf-8")).hexdigest()
                    except UnicodeEncodeError:
                        counts["nonUtf8Rows"] += 1
                        continue
                    key = (project, filename, fingerprint, label)
                    if key in seen:
                        counts["repeatedObservations"] += 1
                        continue
                    seen.add(key)
                    hash_projects.setdefault(fingerprint, set()).add(project)
                    observation = FileObservation(project, fingerprint, int(label == "true"))
                    if fingerprint not in vectors:
                        features = extract_java_features(source)
                        vectors[fingerprint] = [features[name] for name in FEATURE_NAMES]
                    observations.append(observation)
    eligible = [row for row in observations if len(hash_projects[row.source_hash]) == 1]
    counts["crossProjectDuplicateRows"] = len(observations) - len(eligible)
    counts["retainedRows"] = len(eligible)
    if len({row.project for row in eligible}) != 9:
        raise ValueError("Expected eligible Java files from all nine projects.")
    return eligible, np.array([vectors[row.source_hash] for row in eligible]), counts


def evaluate(labels, probabilities, threshold):
    classes = probabilities >= threshold
    tn, fp, fn, tp = confusion_matrix(labels, classes, labels=[0, 1]).ravel()
    return dict(
        rocAuc=float(roc_auc_score(labels, probabilities)),
        averagePrecision=float(average_precision_score(labels, probabilities)),
        brierScore=float(brier_score_loss(labels, probabilities)),
        precision=float(precision_score(labels, classes, zero_division=0)),
        recall=float(recall_score(labels, classes, zero_division=0)),
        f1=float(f1_score(labels, classes, zero_division=0)),
        trueNegatives=int(tn), falsePositives=int(fp), falseNegatives=int(fn), truePositives=int(tp),
    )


def fit(rows, labels):
    scaler = StandardScaler().fit(rows)
    model = LogisticRegression(solver="lbfgs", max_iter=1000, random_state=SEED)
    return scaler, model.fit(scaler.transform(rows), labels)


def validation_cutoff(rows, labels, groups):
    scores = np.empty(len(labels))
    folds = GroupKFold(n_splits=len(set(groups)))
    for fit_indices, validation_indices in folds.split(rows, groups=groups):
        scaler, model = fit(rows[fit_indices], labels[fit_indices])
        scores[validation_indices] = model.predict_proba(scaler.transform(rows[validation_indices]))[:, 1]
    precision, recall, thresholds = precision_recall_curve(labels, scores)
    denominators = precision[:-1] + recall[:-1]
    f1 = np.divide(2 * precision[:-1] * recall[:-1], denominators,
                   out=np.zeros_like(denominators), where=denominators != 0)
    eligible = (thresholds > 0) & (thresholds < 1)
    # On a tie choose the higher cutoff to limit the number of alerts.
    candidates = np.flatnonzero(eligible & (f1 == f1[eligible].max()))
    best = candidates[-1]
    return float(thresholds[best]), float(f1[best])


def train_release_model(archive: Path = ARCHIVE_PATH, output: Path = JAVA_RELEASE_MODEL_PATH,
                        report_path: Path = REPORT_PATH) -> ModelArtifact:
    observations, rows, counts = extract_dataset(archive)
    labels = np.array([row.label for row in observations])
    projects = np.array([row.project for row in observations])
    splitter = GroupShuffleSplit(n_splits=1, test_size=3, random_state=SEED)
    train, test = next(splitter.split(rows, groups=projects))
    train_projects, test_projects = sorted(set(projects[train])), sorted(set(projects[test]))
    train_hashes = {observations[index].source_hash for index in train}
    if train_hashes.intersection(observations[index].source_hash for index in test):
        raise ValueError("Exact source overlap between train and test projects.")

    threshold, validation_f1 = validation_cutoff(rows[train], labels[train], projects[train])
    scaler, classifier = fit(rows[train], labels[train])
    scores = classifier.predict_proba(scaler.transform(rows[test]))[:, 1]
    metrics = evaluate(labels[test], scores, threshold)
    loc_scaler, loc_model = fit(rows[train, :1], labels[train])
    loc_scores = loc_model.predict_proba(loc_scaler.transform(rows[test, :1]))[:, 1]
    train_prevalence = float(np.mean(labels[train]))
    test_prevalence = float(np.mean(labels[test]))
    per_project = {}
    for project in test_projects:
        mask = projects[test] == project
        per_project[project] = {
            "rows": int(sum(mask)), "positives": int(sum(labels[test][mask])),
            "model": evaluate(labels[test][mask], scores[mask], threshold),
        }

    weights = classifier.coef_[0] / scaler.scale_
    artifact = ModelArtifact(
        schemaVersion=2, featureVersion="java-static-v1", featureOrder=list(FEATURE_NAMES),
        datasetStatus="labeled_dataset", datasetName="LINE-DP Java file-level benchmark",
        datasetRevision=REVISION, datasetSha256=ARCHIVE_SHA256, trainingRows=len(train),
        modelName="Java logistic regression v2", backgroundMean=scaler.mean_.tolist(),
        weights=dict(zip(FEATURE_NAMES, map(float, weights), strict=True)),
        intercept=float(classifier.intercept_[0] - weights @ scaler.mean_),
        evaluation=ModelEvaluation(testProjects=test_projects, testRows=len(test), threshold=threshold,
                                   metrics={key: value for key, value in metrics.items() if isinstance(value, float)}),
    )
    portable_scores = [artifact.probability(dict(zip(FEATURE_NAMES, row, strict=True))) for row in rows[test]]
    if not np.allclose(portable_scores, scores, atol=1e-10, rtol=0):
        raise RuntimeError("The exported artifact differs from scikit-learn inference.")
    report = dict(
        artifactId=artifact.artifact_id, datasetUrl=ARCHIVE_URL, datasetSha256=ARCHIVE_SHA256,
        seed=SEED, threshold=threshold, referenceThreshold=REFERENCE_THRESHOLD,
        thresholdSelection="Maximum F1 on out-of-fold training predictions (one project held out per fold)",
        outOfFoldTrainingF1=validation_f1, sklearnVersion=sklearn.__version__, featureVersion=artifact.featureVersion,
        filterCounts=dict(counts), trainProjects=train_projects, testProjects=test_projects,
        trainRows=len(train), testRows=len(test), trainPositives=int(sum(labels[train])),
        testPositives=int(sum(labels[test])), testPrevalence=test_prevalence, model=metrics,
        modelAtReferenceThreshold=evaluate(labels[test], scores, REFERENCE_THRESHOLD),
        locOnlyAtReferenceThreshold=evaluate(labels[test], loc_scores, REFERENCE_THRESHOLD),
        constantAtReferenceThreshold=evaluate(labels[test], np.full(len(test), train_prevalence), REFERENCE_THRESHOLD),
        perProject=per_project,
    )
    write_artifact(artifact, output)
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    return artifact


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, default=ARCHIVE_PATH, help=f"Pinned ZIP from {ARCHIVE_URL}")
    args = parser.parse_args()
    train_release_model(args.archive)
