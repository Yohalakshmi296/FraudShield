# FraudShield — Credit Card Fraud Detection System

**An end-to-end machine learning application for detecting potentially fraudulent credit card transactions using Logistic Regression and Random Forest.**

FraudShield is a full-stack machine learning project that analyzes credit card transactions, predicts the likelihood of fraud, and provides an interactive dashboard for monitoring transaction activity and model performance.

The application supports individual transaction predictions as well as bulk CSV analysis, making it possible to evaluate transactions through a simple web interface.

---

## Application Preview

### Dashboard
![FraudShield Dashboard](docs/images/dashboard.png)

### Single Transaction Prediction
![Transaction Prediction](docs/images/prediction.png)

### Bulk CSV Analysis
![Bulk Analysis](docs/images/bulk-analysis.png)

### Prediction History
![Prediction History](docs/images/history.png)

### Model Performance
![Model Performance](docs/images/model-performance.png)

---

## Features

### 1. Interactive Dashboard
- Monitor the total number of analyzed transactions.
- View potential fraud and legitimate transaction counts.
- Track the overall flagged transaction rate.
- Visualize recent fraud risk scores.
- View the distribution of predicted transaction classes.

### 2. Individual Transaction Prediction
- Enter transaction features through an interactive form.
- Analyze individual transactions using the trained machine learning model.
- Receive a fraud probability score.
- Classify transactions as potentially fraudulent or legitimate.
- Load sample transaction data for testing.

### 3. Bulk CSV Analysis
- Upload a CSV file containing multiple transactions.
- Analyze up to 10,000 rows per upload.
- Generate predictions for multiple transactions in a single request.
- View the distribution of predicted fraudulent and legitimate transactions.

**Expected CSV columns:**

`Time`, `Amount`, `V1`, `V2`, ..., `V28`

The original `Class` column, if present, is ignored during prediction.

### 4. Machine Learning Model Evaluation
Two machine learning algorithms are implemented and evaluated:

- Logistic Regression
- Random Forest Classifier

The model performance section displays:
- Accuracy
- Precision
- Recall
- F1-score
- ROC-AUC
- PR-AUC
- Confusion Matrix

### 5. Prediction History
- Store prediction records in a local SQLite database.
- View recent transaction predictions.
- Track transaction IDs, amounts, fraud scores and classifications.
- Identify whether predictions originated from individual or CSV analysis.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| UI Styling | CSS |
| Backend | Python, FastAPI |
| Machine Learning | Scikit-learn |
| Data Processing | Pandas, NumPy |
| Model Persistence | Joblib |
| Database | SQLite |
| API Documentation | Swagger UI |
| Version Control | Git, GitHub |

---

## System Architecture

FraudShield follows a frontend-backend architecture in which the React application communicates with a Python FastAPI backend through REST APIs.

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[Input Validation]
    D --> E[Feature Processing]
    E --> F[Trained ML Models]
    F --> G[Fraud Prediction]
    G --> H[Prediction Result]
    G --> I[SQLite Database]
    I --> J[Prediction History]
    H --> B
    J --> B
```

### Workflow

1. The user enters transaction details or uploads a CSV file.
2. The React frontend sends the input to the FastAPI backend.
3. The backend validates and processes the transaction features.
4. The trained machine learning model generates predictions.
5. The prediction results are returned to the frontend.
6. Prediction records are stored in SQLite.
7. The dashboard and history section display the available results.

---

## Machine Learning Approach

### Dataset

FraudShield uses the **European Credit Card Fraud Detection Dataset** available on Kaggle.

Dataset: [Credit Card Fraud Detection — Kaggle](https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud)

The dataset contains anonymized credit card transaction information.

Important features include:

| Feature | Description |
|---|---|
| Time | Seconds elapsed between the transaction and the first transaction in the dataset |
| Amount | Transaction amount |
| V1–V28 | Anonymized numerical features obtained through PCA |
| Class | Target variable indicating legitimate or fraudulent transactions |

The target variable is:

- `0` — Legitimate transaction
- `1` — Fraudulent transaction

The `Class` column is used for model training and evaluation, but is not used as an input during prediction.

### Models Implemented

**1. Logistic Regression**

A supervised classification algorithm used as a baseline model for identifying fraudulent transactions.

**2. Random Forest**

An ensemble learning algorithm that combines multiple decision trees to perform classification.

Both models are evaluated using a stratified holdout test set.

### Evaluation Metrics

Fraud detection is an imbalanced classification problem because legitimate transactions significantly outnumber fraudulent transactions.

Therefore, accuracy alone is not sufficient to evaluate model performance.

FraudShield uses multiple evaluation metrics, including:

- **Precision:** Measures how many transactions predicted as fraudulent are actually fraudulent.
- **Recall:** Measures how many actual fraudulent transactions are successfully identified.
- **F1-score:** Harmonic mean of precision and recall.
- **ROC-AUC:** Measures the model's ability to distinguish between the two classes across classification thresholds.
- **PR-AUC:** Evaluates the precision-recall trade-off, particularly useful for imbalanced datasets.

### Random Forest Evaluation Results

The following results are displayed in the current application.

| Metric | Score |
|---|---:|
| Accuracy | 97.55% |
| Precision | 6.10% |
| Recall | 91.84% |
| F1-score | 11.44% |
| ROC-AUC | 97.21% |
| PR-AUC | 71.90% |

**Confusion Matrix**

| Classification | Count |
|---|---:|
| True Negatives | 55,478 |
| False Positives | 1,386 |
| False Negatives | 8 |
| True Positives | 90 |

**Interpretation:** The evaluated Random Forest model achieves high recall, identifying most fraudulent transactions in the holdout test set. However, its relatively low precision indicates a substantial number of false positives.

This demonstrates the importance of balancing fraud detection and false alarm rates when developing fraud detection systems.

---

## Installation and Setup

Follow these instructions to run FraudShield locally.

### Prerequisites

Make sure the following tools are installed:

- Python 3.10 or later
- Node.js 20 or later
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Yohalakshmi296/FraudShield.git
```

Navigate into the project:

```bash
cd FraudShield
```

### 2. Download the Dataset

Download the European Credit Card Fraud Detection dataset from:

https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud

Place the downloaded `creditcard.csv` file inside the `data/` directory.

The dataset is not included in this repository because of its size.

Your folder structure should look like:

```text
FraudShield/
│
├── backend/
├── frontend/
├── data/
│   ├── creditcard.csv
│   ├── README.md
│   └── sample_template.csv
│
├── .gitignore
└── README.md
```

### 3. Backend Setup

Open a terminal in the project directory.

Navigate to the backend:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate the environment on Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

### 4. Train the Machine Learning Models

Make sure the dataset is present inside the `data/` directory.

From the `backend/` directory, execute:

```bash
python train.py
```

This trains the implemented models and generates the model artifacts and evaluation metrics required by the application.

### 5. Start the Backend Server

From the `backend/` directory, run:

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

The backend API will be available at:

http://localhost:8000

Interactive API documentation:

http://localhost:8000/docs

Keep this terminal running.

### 6. Frontend Setup

Open a second terminal in the main project directory.

Navigate to the frontend:

```bash
cd frontend
```

Install the frontend dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the application in your browser:

http://localhost:5173

**FraudShield should now be running locally.**

---

## Project Structure

```text
FraudShield/
│
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   └── main.py
│   │
│   ├── requirements.txt
│   └── train.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── main.jsx
│   │   └── styles.css
│   │
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── data/
│   ├── README.md
│   └── sample_template.csv
│
├── docs/
│   └── images/
│       ├── dashboard.png
│       ├── prediction.png
│       ├── bulk-analysis.png
│       ├── history.png
│       └── model-performance.png
│
├── .gitignore
└── README.md
```

---

## Future Improvements

The following features are planned for future versions:

- User registration and login functionality.
- Individual user accounts and personalized prediction history.
- Separate guest and registered-user experiences.
- Export bulk analysis results as CSV.
- Improved model optimization to reduce false positives.
- Additional machine learning algorithms.
- Cloud deployment and persistent database hosting.

---

## Learning Outcomes

This project provides practical experience with:

- End-to-end machine learning application development.
- Supervised machine learning and classification.
- Imbalanced dataset evaluation.
- Data preprocessing and feature engineering.
- Building REST APIs using FastAPI.
- Developing interactive interfaces using React.
- Integrating machine learning models with a web application.
- Database integration using SQLite.
- Git and GitHub version control.
- Full-stack application architecture.

---

## Disclaimer

FraudShield is an educational machine learning portfolio project.

It is intended for learning, experimentation and demonstration purposes only. Predictions should not be used as the sole basis for real financial decisions.

---

## Author

**Yohalakshmi**

Computer Science and Engineering Student

GitHub: [@Yohalakshmi296](https://github.com/Yohalakshmi296)

---

## Support

If you find this project interesting, consider giving the repository a star!

**Repository:** https://github.com/Yohalakshmi296/FraudShield

---

*Built as a hands-on machine learning and full-stack development project.*
