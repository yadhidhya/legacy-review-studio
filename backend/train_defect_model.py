"""Train once and export a portable, data-only logistic regression artifact."""

import hashlib
import json
import tempfile
from pathlib import Path

from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

from services.prediction_service import FEATURE_NAMES, MODEL_PATH, ModelArtifact, extract_java_features


DATASET_PATH = Path(__file__).resolve().parent / "data" / "java_defect_development_v1.json"


def train_model(output: Path = MODEL_PATH) -> ModelArtifact:
    raw_dataset = DATASET_PATH.read_bytes()
    dataset = json.loads(raw_dataset)
    records = [extract_java_features(row["source"]) for row in dataset["samples"]]
    rows = [[record[name] for name in FEATURE_NAMES] for record in records]
    labels = [row["defective"] for row in dataset["samples"]]
    scaler = StandardScaler()
    scaled_rows = scaler.fit_transform(rows)
    classifier = LogisticRegression(solver="lbfgs", max_iter=1000, random_state=0)
    classifier.fit(scaled_rows, labels)

    # Fold standardization into the coefficients for inference without pickle or sklearn.
    weights = classifier.coef_[0] / scaler.scale_
    artifact = ModelArtifact(
        schemaVersion=1,
        featureVersion="java-static-v1",
        datasetStatus=dataset["status"],
        datasetName=dataset["name"],
        datasetSha256=hashlib.sha256(raw_dataset).hexdigest(),
        trainingRows=len(labels),
        modelName="Java logistic regression v1",
        weights={name: float(weight) for name, weight in zip(FEATURE_NAMES, weights)},
        intercept=float(classifier.intercept_[0] - weights @ scaler.mean_),
    )
    for record, probabilities in zip(records, classifier.predict_proba(scaled_rows)):
        if abs(artifact.probability(record) - probabilities[1]) > 1e-10:
            raise RuntimeError("The exported model differs from scikit-learn inference.")

    write_artifact(artifact, output)
    return artifact


def write_artifact(artifact: ModelArtifact, output: Path) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output.parent, suffix=".tmp", delete=False) as file:
        temp_path = Path(file.name)
        file.write((artifact.model_dump_json(indent=2, exclude_none=True) + "\n").encode("utf-8"))
    try:
        temp_path.replace(output)
    finally:
        temp_path.unlink(missing_ok=True)


if __name__ == "__main__":
    model = train_model()
    print(f"Saved {MODEL_PATH.name}, fitted on {model.trainingRows} handwritten Java samples.")
    print("Development baseline. No held-out evaluation performed.")
