from pathlib import Path
import json
import warnings

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix, accuracy_score
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

warnings.filterwarnings("ignore")

ROOT = Path(__file__).resolve().parent
PROJECT_ROOT = ROOT.parent
DATA_PATH = PROJECT_ROOT / "data" / "creditcard.csv"
ARTIFACTS = ROOT / "artifacts"
ARTIFACTS.mkdir(exist_ok=True)

FEATURES = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount"]
TARGET = "Class"


def main():
    if not DATA_PATH.exists():
        raise SystemExit(
            f"\nDataset not found: {DATA_PATH}\n"
            "Download creditcard.csv from the Kaggle dataset and put it in the project's data folder.\n"
        )

    print("Loading dataset...")
    df = pd.read_csv(DATA_PATH)
    required = FEATURES + [TARGET]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise SystemExit(f"Dataset is missing columns: {missing}")

    df = df[required].dropna()
    X = df[FEATURES].astype(float)
    y = df[TARGET].astype(int)

    if y.nunique() != 2:
        raise SystemExit("The Class column must contain both 0 and 1.")

    print(f"Rows: {len(df):,} | Fraud cases: {int(y.sum()):,} | Fraud rate: {y.mean()*100:.3f}%")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    candidates = {
        "Logistic Regression": Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", LogisticRegression(
                class_weight="balanced", max_iter=1500, solver="lbfgs"
            )),
        ]),
        "Random Forest": RandomForestClassifier(
            n_estimators=180, max_depth=16, min_samples_leaf=2,
            class_weight="balanced_subsample", n_jobs=-1, random_state=42
        ),
    }

    reports = {}
    best_name, best_model, best_ap = None, None, -1

    for name, estimator in candidates.items():
        print(f"\nTraining {name}...")
        estimator.fit(X_train, y_train)
        probabilities = estimator.predict_proba(X_test)[:, 1]
        # The default 0.5 threshold is transparent and easy to reproduce.
        predictions = (probabilities >= 0.5).astype(int)
        tn, fp, fn, tp = confusion_matrix(y_test, predictions, labels=[0, 1]).ravel()
        ap = average_precision_score(y_test, probabilities)
        report = {
            "model": name,
            "accuracy": round(float(accuracy_score(y_test, predictions)), 6),
            "precision": round(float(precision_score(y_test, predictions, zero_division=0)), 6),
            "recall": round(float(recall_score(y_test, predictions, zero_division=0)), 6),
            "f1": round(float(f1_score(y_test, predictions, zero_division=0)), 6),
            "roc_auc": round(float(roc_auc_score(y_test, probabilities)), 6),
            "pr_auc": round(float(ap), 6),
            "confusion_matrix": {"true_negative": int(tn), "false_positive": int(fp),
                                 "false_negative": int(fn), "true_positive": int(tp)},
        }
        reports[name] = report
        print(f"PR-AUC: {ap:.4f} | Precision: {report['precision']:.4f} | Recall: {report['recall']:.4f}")
        if ap > best_ap:
            best_name, best_model, best_ap = name, estimator, ap

    joblib.dump(best_model, ARTIFACTS / "fraud_model.joblib")
    metadata = {
        "selected_model": best_name,
        "threshold": 0.5,
        "test_size": 0.2,
        "random_state": 42,
        "training_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "class_distribution": {"legitimate": int((y == 0).sum()), "fraud": int((y == 1).sum())},
        "models": reports,
        "note": "Holdout metrics at threshold 0.5. PR-AUC is especially informative for this imbalanced dataset. Educational prototype only."
    }
    (ARTIFACTS / "metrics.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"\nSelected model: {best_name}")
    print(f"Saved model to: {ARTIFACTS / 'fraud_model.joblib'}")
    print(f"Saved metrics to: {ARTIFACTS / 'metrics.json'}")
    print("\nTraining complete. Start the API with: uvicorn app.main:app --reload")


if __name__ == "__main__":
    main()
