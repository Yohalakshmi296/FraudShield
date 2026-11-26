# FraudShield — Credit Card Fraud Detection

A full-stack portfolio project for detecting potentially fraudulent credit-card transactions.

## Stack
- Python, Pandas, NumPy, scikit-learn
- FastAPI + Uvicorn
- React + Vite
- SQLite (local prediction history)
- Recharts

## Important dataset note
This project uses the European Credit Card Fraud Detection dataset from Kaggle:
https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud

Download `creditcard.csv` and place it at `data/creditcard.csv`. Do not commit the full dataset to GitHub.
The dataset's V1–V28 fields are anonymised PCA features. This demo is an educational prototype, not a production banking/fraud-prevention system.

## Requirements
- Python 3.10 or newer
- Node.js 20 or newer (18+ may also work)
- Git (for GitHub upload)

## 1. Project setup
Open this folder in VS Code.

### Backend (Windows PowerShell)
```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..
```

If PowerShell blocks activation, run:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```
Then activate the environment again.

### Put the dataset in place
Your file should be:
`FraudShield/data/creditcard.csv`

### Train the model
From the project root:
```powershell
cd backend
python train.py
```
Training creates:
- `backend/artifacts/fraud_model.joblib`
- `backend/artifacts/metrics.json`

The script compares Logistic Regression and Random Forest using a stratified holdout set. It selects the model with the higher Average Precision (PR-AUC). Scaling and class weighting are handled inside the training pipeline. No oversampling is applied before splitting, avoiding data leakage.

## 2. Start the backend
Keep the terminal in `backend` with the virtual environment activated:
```powershell
uvicorn app.main:app --reload
```
Backend: http://localhost:8000
API documentation: http://localhost:8000/docs

## 3. Start the frontend
Open a SECOND terminal in VS Code:
```powershell
cd frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

The frontend is configured to call `http://localhost:8000`. Keep both terminals running while using the app.

## 4. Use the app
- Dashboard: summary and recent prediction history.
- Predict: load a sample row from the local dataset or enter all 30 features.
- Bulk analysis: upload a CSV containing `Time`, `Amount`, and `V1` through `V28`.
- Model performance: view the holdout-set metrics from training.

For bulk upload, the CSV can be the original Kaggle file; if it contains `Class`, that column is ignored during prediction. Predictions are not ground truth. Use a labelled holdout dataset only for model evaluation.

## 5. GitHub
Before uploading, check `.gitignore`. The dataset, virtual environment, local database and model artifacts are excluded. The README and source code should be committed.

```powershell
git init
git add .
git status
git commit -m "Build FraudShield fraud detection application"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/FraudShield.git
git push -u origin main
```
Replace `YOUR-USERNAME` with your GitHub username. Create an empty public repository named `FraudShield` on GitHub first. Do not add a README on GitHub if you already have this local README.

## Troubleshooting
- `Dataset not found`: confirm `data/creditcard.csv` exists at the project root.
- `Model not found`: run `python train.py` from the `backend` folder.
- `ModuleNotFoundError`: activate `.venv` and run `pip install -r requirements.txt`.
- Frontend cannot reach backend: make sure Uvicorn is running at port 8000.
- Port in use: stop the other process or run Uvicorn on another port and update `frontend/src/api.js`.

## Project limitations
The Kaggle dataset contains anonymised features, not merchant names, card numbers, or customer profiles. The probability is a model score, not a calibrated real-world probability of fraud. Thresholds should be selected based on the cost of false positives and false negatives. Do not use this demo to make real financial decisions.
