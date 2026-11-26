from pathlib import Path
import json
import sqlite3
from datetime import datetime, timezone
from typing import List

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"
MODEL_PATH = ARTIFACTS / "fraud_model.joblib"
METRICS_PATH = ARTIFACTS / "metrics.json"
DATA_PATH = ROOT.parent / "data" / "creditcard.csv"
DB_PATH = ROOT / "fraudshield.db"

FEATURES = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount"]

app = FastAPI(title="FraudShield API", version="1.0.0",
              description="Educational credit-card fraud detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = None
model_metadata = None


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                amount REAL NOT NULL,
                probability REAL NOT NULL,
                prediction INTEGER NOT NULL,
                source TEXT NOT NULL
            )
        """)
        conn.commit()


def load_artifacts():
    global model, model_metadata
    if MODEL_PATH.exists():
        model = joblib.load(MODEL_PATH)
    if METRICS_PATH.exists():
        model_metadata = json.loads(METRICS_PATH.read_text(encoding="utf-8"))


def save_prediction(amount: float, probability: float, prediction: int, source: str):
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO predictions(created_at, amount, probability, prediction, source) VALUES (?, ?, ?, ?, ?)",
            (datetime.now(timezone.utc).isoformat(), float(amount), float(probability), int(prediction), source),
        )
        conn.commit()
        return cur.lastrowid


def require_model():
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Trained model not found. From the backend folder, run: python train.py",
        )


class Transaction(BaseModel):
    Time: float = Field(ge=0)
    Amount: float = Field(ge=0)
    V1: float
    V2: float
    V3: float
    V4: float
    V5: float
    V6: float
    V7: float
    V8: float
    V9: float
    V10: float
    V11: float
    V12: float
    V13: float
    V14: float
    V15: float
    V16: float
    V17: float
    V18: float
    V19: float
    V20: float
    V21: float
    V22: float
    V23: float
    V24: float
    V25: float
    V26: float
    V27: float
    V28: float


def transaction_frame(data: dict) -> pd.DataFrame:
    return pd.DataFrame([[data[f] for f in FEATURES]], columns=FEATURES)


def predict_frame(frame: pd.DataFrame, source: str):
    require_model()
    missing = [c for c in FEATURES if c not in frame.columns]
    if missing:
        raise HTTPException(status_code=400, detail=f"CSV is missing required columns: {', '.join(missing)}")
    clean = frame[FEATURES].apply(pd.to_numeric, errors="coerce")
    if clean.isna().any().any() or not np.isfinite(clean.to_numpy()).all():
        raise HTTPException(status_code=400, detail="Transaction features must contain valid finite numbers.")
    probabilities = model.predict_proba(clean)[:, 1]
    threshold = float((model_metadata or {}).get("threshold", 0.5))
    output = []
    for idx, probability in enumerate(probabilities):
        pred = int(probability >= threshold)
        amount = float(clean.iloc[idx]["Amount"])
        row_id = save_prediction(amount, float(probability), pred, source)
        output.append({
            "id": row_id,
            "amount": amount,
            "fraud_probability": round(float(probability), 6),
            "prediction": pred,
            "label": "Potential fraud" if pred else "Likely legitimate",
            "risk": "High" if probability >= max(threshold, 0.5) else ("Medium" if probability >= 0.2 else "Low"),
        })
    return output


@app.on_event("startup")
def startup():
    init_db()
    load_artifacts()


@app.get("/")
def root():
    return {"name": "FraudShield API", "docs": "/docs", "status": "running"}


@app.get("/api/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.get("/api/dashboard")
def dashboard():
    with get_db() as conn:
        total = conn.execute("SELECT COUNT(*) FROM predictions").fetchone()[0]
        fraud = conn.execute("SELECT COUNT(*) FROM predictions WHERE prediction = 1").fetchone()[0]
        avg_risk = conn.execute("SELECT AVG(probability) FROM predictions").fetchone()[0]
        recent = conn.execute(
            "SELECT * FROM predictions ORDER BY id DESC LIMIT 8"
        ).fetchall()
    return {
        "total_analyzed": total,
        "fraud_detected": fraud,
        "legitimate": total - fraud,
        "fraud_rate": round((fraud / total * 100), 2) if total else 0,
        "average_risk": round(float(avg_risk or 0) * 100, 2),
        "model_loaded": model is not None,
        "recent": [dict(row) for row in recent],
    }


@app.post("/api/predict")
def predict(transaction: Transaction):
    frame = transaction_frame(transaction.model_dump())
    return predict_frame(frame, "single")[0]


@app.post("/api/predict/bulk")
async def predict_bulk(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file.")
    try:
        content = await file.read()
        if len(content) > 15 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="CSV must be 15 MB or smaller.")
        from io import BytesIO
        frame = pd.read_csv(BytesIO(content))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="Could not read this CSV file.")
    if len(frame) == 0:
        raise HTTPException(status_code=400, detail="The CSV contains no transactions.")
    if len(frame) > 10000:
        raise HTTPException(status_code=400, detail="Please upload at most 10,000 rows at a time.")
    results = predict_frame(frame, "csv")
    fraud_count = sum(item["prediction"] for item in results)
    return {
        "filename": file.filename,
        "total": len(results),
        "fraud_detected": fraud_count,
        "legitimate": len(results) - fraud_count,
        "results": results,
    }


@app.get("/api/history")
def history(limit: int = 100):
    limit = max(1, min(limit, 500))
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM predictions ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
    return [dict(row) for row in rows]


@app.get("/api/model-metrics")
def model_metrics():
    if model_metadata is None:
        raise HTTPException(status_code=404, detail="Model metrics not found. Train the model first.")
    return model_metadata


@app.get("/api/sample")
def sample():
    if not DATA_PATH.exists():
        raise HTTPException(status_code=404, detail="Dataset not found at data/creditcard.csv.")
    try:
        df = pd.read_csv(DATA_PATH, nrows=100)
        row = df.iloc[0]
        return {feature: float(row[feature]) for feature in FEATURES}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not load sample row: {exc}")
