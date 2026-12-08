
<div align="center">

# RetainIQ AI

### Predict. Explain. Retain.

**An end-to-end customer retention intelligence platform
powered by Machine Learning, Explainable AI and Business Analytics.**

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

![Scikit Learn](https://img.shields.io/badge/Scikit_Learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![Pandas](https://img.shields.io/badge/Pandas-150458?style=for-the-badge&logo=pandas&logoColor=white)
![NumPy](https://img.shields.io/badge/NumPy-013243?style=for-the-badge&logo=numpy&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![SHAP](https://img.shields.io/badge/SHAP-Explainable_AI-A38B60?style=for-the-badge)

</div>

---

## Project Overview

RetainIQ AI is a full-stack customer retention intelligence
platform designed to help users understand customer churn,
identify at-risk customers, interpret machine learning
predictions and develop targeted retention strategies.

Unlike conventional churn prediction applications,
RetainIQ AI integrates exploratory data analysis,
predictive modeling, SHAP explainability, revenue
intelligence and retention campaign planning within
a unified interactive platform.

The application also supports custom CSV uploads through
Data Discovery Studio, allowing users to analyze their
own compatible customer datasets.

## Problem Statement

Customer churn is a significant challenge for
subscription-based businesses.

Traditional reporting tools often focus on historical
customer behavior without providing sufficient insight
into predictive risk, individual churn drivers or
potential retention opportunities.

RetainIQ AI addresses this gap by combining customer
analytics, machine learning inference, explainability
and business decision support.

## Platform Highlights

| Capability | Details |
|---|---|
| Intelligence Workspaces | 7 |
| Machine Learning Algorithms | 3 |
| Built-in Customer Records | 7,043 |
| Model Input Features | 19 |
| Automated Test Cases | 42 |
| Maximum Custom Dataset Size | 10,000 records |
| Maximum CSV File Size | 5 MB |
| Explainability | SHAP |
| Frontend | React and Tailwind CSS |
| Backend | FastAPI |
| Design System | Champagne & Ivory |

---

## Seven Intelligence Workspaces

### 01. Customer Intelligence

- Exploratory data analysis
- Historical churn analysis
- Customer segmentation
- Contract and service analysis
- Interactive filters
- Dataset quality assessment
- Automated descriptive insights

### 02. Executive Dashboard

- Business intelligence KPIs
- Customer risk heatmaps
- Revenue exposure analysis
- Customer portfolio visualization
- Subscription lifecycle analytics
- Retention what-if simulation
- CSV and printable reports

### 03. Model Intelligence Lab

- Logistic Regression
- Random Forest
- XGBoost
- Model comparison
- ROC-AUC and ROC curve visualization
- Confusion matrix analysis
- Interactive individual churn prediction
- Independent test-set evaluation

### 04. Explainable AI Studio

- SHAP-based global feature importance
- Individual customer explanations
- Positive and negative feature contributions
- Primary churn risk drivers
- Protective factors
- Prediction reconstruction
- SHAP additivity verification

### 05. Risk & Revenue Intelligence

- Customer-level churn scoring
- High, moderate and low-risk segmentation
- Probability-weighted revenue exposure
- Customer prioritization
- Contract-level revenue analysis
- Search, filtering and sorting
- Downloadable risk reports

### 06. Retention Strategy Studio

- Rule-based retention recommendations
- SHAP-informed individual action plans
- Customer campaign selection
- Customer intervention prioritization
- Campaign budget simulation
- Hypothetical ROI analysis
- Downloadable retention action plans

### 07. Data Discovery Studio

An independent workspace that allows users to
analyze their own compatible telecom customer datasets.

Features include:

- Custom CSV upload
- Downloadable sample dataset
- Intelligent feature detection
- Automatic column alias mapping
- Manual feature mapping
- Dataset compatibility assessment
- Missing value detection
- Duplicate record detection
- Controlled data cleaning
- Dynamic dataset analytics
- Batch churn predictions
- Custom risk segmentation
- Revenue exposure calculations
- Individual SHAP explanations
- Personalized retention recommendations
- Custom campaign planning
- Campaign economics simulator
- Downloadable CSV reports
- Printable executive PDF reports

Uploaded data is processed independently without
overwriting the original demonstration dataset.

---

## Machine Learning Performance

Three classification algorithms were evaluated:

- Logistic Regression
- Random Forest
- XGBoost

Model selection was based on validation ROC-AUC,
followed by evaluation on a held-out test dataset.

### Held-out Test Results

| Evaluation Metric | Result |
|---|---:|
| Accuracy | 78.78% |
| Precision | 61.76% |
| Recall | 52.67% |
| F1 Score | 0.5685 |
| ROC-AUC | 0.8326 |
| Test Records | 1,409 |

### Confusion Matrix

| Actual / Predicted | No Churn | Churn |
|---|---:|---:|
| No Churn | 913 | 122 |
| Churn | 177 | 197 |

The model demonstrates useful discrimination between
churned and retained customers, with an ROC-AUC of 0.8326.

Recall remains an area for future improvement,
particularly when identifying customers who actually churn.

---

## System Architecture

```mermaid
flowchart TD
    A[React and Tailwind CSS Frontend]
    B[FastAPI Backend]
    C[Built-in Telco Dataset]
    D[Custom CSV Upload]
    E[Data Validation and Feature Mapping]
    F[Data Preprocessing Pipeline]
    G[Trained Machine Learning Model]
    H[SHAP Explainability]
    I[Customer Risk Intelligence]
    J[Revenue Exposure Analysis]
    K[Retention Strategy Engine]
    L[Campaign Simulation]
    M[Interactive Dashboards and Reports]

    A --> B
    B --> C
    B --> D
    D --> E
    E --> F
    C --> F
    F --> G
    G --> H
    G --> I
    I --> J
    I --> K
    H --> K
    K --> L
    H --> M
    J --> M
    L --> M
```

## Custom Dataset Workflow

```mermaid
flowchart LR
    A[Upload CSV] --> B[Validate Dataset]
    B --> C{Compatible?}
    C -->|No| D[Review Validation Issues]
    D --> B
    C -->|Yes| E[Confirm Feature Mapping]
    E --> F[Batch Predictions]
    F --> G[Custom Analytics]
    F --> H[SHAP Explanations]
    G --> I[Retention Campaigns]
    H --> I
    I --> J[Download Reports]
```

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI, Uvicorn |
| Machine Learning | Scikit-learn, XGBoost |
| Explainable AI | SHAP |
| Data Processing | Pandas, NumPy |
| Visualization | Recharts |
| Model Persistence | Joblib |
| API Communication | Axios |
| Icons | Lucide React |
| Version Control | Git and GitHub |
| Development Environment | Visual Studio Code |
| Testing | Python unittest |

## Dataset

The platform uses the IBM Telco Customer Churn
sample dataset for demonstration and model development.

The dataset contains 7,043 historical customer records
and includes subscription information, billing details,
service usage, tenure and churn outcomes.

Dataset reference:

https://www.kaggle.com/datasets/blastchar/telco-customer-churn

The dataset must be obtained and used in accordance
with its applicable source and redistribution terms.

## Machine Learning Methodology

1. Dataset preparation and quality assessment
2. Missing value treatment
3. Numerical feature scaling
4. Categorical feature encoding
5. Stratified training, validation and test split
6. Training multiple classification algorithms
7. Validation-based model selection
8. Held-out test evaluation
9. Model persistence
10. Batch and individual inference
11. SHAP-based model interpretation

---

## Project Structure

```text
RetainIQ-AI/
|
|-- backend/
|   |-- data/
|   |-- models/
|   |-- main.py
|   |-- server.py
|   |-- train_model.py
|   |-- ml_api.py
|   |-- explain_api.py
|   |-- risk_api.py
|   |-- dashboard_api.py
|   |-- retention_api.py
|   |-- discovery_api.py
|   |-- discovery_predict_api.py
|   |-- discovery_retention_api.py
|   |-- test_system.py
|   |-- test_discovery.py
|   `-- requirements.txt
|
|-- frontend/
|   |-- src/
|   |   |-- App.jsx
|   |   |-- Analytics.jsx
|   |   |-- ExecutiveDashboard.jsx
|   |   |-- ModelLab.jsx
|   |   |-- Explainability.jsx
|   |   |-- RiskIntelligence.jsx
|   |   |-- RetentionStudio.jsx
|   |   |-- DataDiscovery.jsx
|   |   |-- DiscoveryResults.jsx
|   |   |-- DiscoveryResultsWithRetention.jsx
|   |   |-- DiscoveryRetention.jsx
|   |   |-- main.jsx
|   |   `-- index.css
|   |-- package.json
|   |-- package-lock.json
|   |-- vite.config.js
|   `-- index.html
|
|-- .gitignore
`-- README.md
```

---

## Local Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Chiiradeep/RetainIQ-AI.git
cd RetainIQ-AI
```

### 2. Backend Setup

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Ensure the required sample dataset is available at:

```text
backend/data/telco_churn.csv
```

If the trained model artifacts are unavailable,
generate them using:

```powershell
python train_model.py
```

Start the FastAPI backend:

```powershell
python -m uvicorn server:app --reload --port 8000
```

Backend URL:

http://127.0.0.1:8000

Interactive API documentation:

http://127.0.0.1:8000/docs

### 3. Frontend Setup

Open another terminal from the project root.

```powershell
cd frontend
npm ci
npm run dev
```

Frontend URL:

http://localhost:5173

### 4. Environment Configuration

For a deployed backend, configure the frontend
environment variable:

```env
VITE_API_URL=https://your-backend-url
```

The production backend must allow the deployed
frontend origin through its CORS configuration.

---

## Using Data Discovery Studio

1. Open RetainIQ AI.
2. Select Data Discovery Studio from the top-right button.
3. Download the sample CSV template or use compatible data.
4. Upload the customer dataset.
5. Review automatic feature mappings.
6. Correct any validation issues.
7. Confirm feature meaning and measurement units.
8. Select Analyze Customer Dataset.
9. Explore predictions and interactive analytics.
10. Generate individual SHAP explanations.
11. Build a customized retention campaign.
12. Export prediction reports and action plans.

Only compatible telecom customer attributes can be
used with the existing trained model.

Use synthetic or anonymized customer records.

---

## Automated Testing

The project includes 42 automated test cases
across two testing suites.

| Test Suite | Test Cases |
|---|---:|
| Original platform testing | 21 |
| Data Discovery testing | 21 |
| Total | 42 |

The tests cover:

- API route availability
- Dataset validation
- Intelligent feature mapping
- Controlled data cleaning
- Machine learning predictions
- SHAP explanations
- Revenue exposure calculations
- Retention recommendations
- Campaign filtering
- Sequential dataset isolation

Run the backend tests:

```powershell
cd backend
python test_system.py --global-shap
python test_discovery.py
```

Verify the frontend production build:

```powershell
cd frontend
npm run build
```

---

## User Interface

RetainIQ AI features a custom Champagne & Ivory
design system focused on clarity, accessibility
and professional business intelligence presentation.

The interface includes:

- Responsive workspace navigation
- Dedicated Data Discovery Studio access
- Interactive analytical charts
- Premium metric cards
- Searchable customer tables
- Explainable AI visualizations
- Downloadable business reports

---

## Responsible AI and Limitations

RetainIQ AI is an educational and portfolio project.

- The model was trained on historical telecom data.
- Compatibility checks do not guarantee accuracy
  on unseen customer populations.
- Churn probabilities have not been independently
  calibrated for a specified future time horizon.
- SHAP explanations describe model behavior and
  do not establish causal relationships.
- Revenue exposure is a probability-weighted indicator,
  not a verified forecast of future revenue loss.
- Campaign ROI calculations are hypothetical scenarios.
- Retention recommendations require human review.
- Uploaded-label evaluation is not necessarily
  independent test-set evaluation.
- Public deployment requires appropriate privacy,
  resource management and security controls.
- Real-world business use requires additional
  fairness, calibration and prospective validation.

## Future Enhancements

- Real-time customer data integration
- Automated model monitoring
- Probability calibration
- Drift detection
- Customer retention experiment tracking
- Automated retraining pipelines
- Role-based access control
- Industry-specific prediction models

---

## Author

**Chiiradeep R.**

B.Tech - Artificial Intelligence and Machine Learning

Interested in Data Analytics, Machine Learning,
Explainable AI and Business Intelligence.

GitHub: https://github.com/Chiiradeep

---

## Acknowledgements

- IBM Telco Customer Churn sample dataset
- Scikit-learn
- XGBoost
- SHAP
- Pandas and NumPy
- FastAPI
- React
- Tailwind CSS
- Recharts

---

<div align="center">

### RetainIQ AI

**Beyond predictions. Better relationships.**

Built to transform customer data into meaningful
retention intelligence.

## Live Demo

[![Launch RetainIQ AI](https://img.shields.io/badge/Launch-RetainIQ_AI-A38B60?style=for-the-badge)](https://retain-iq-ai-two.vercel.app/)

- Live Application: https://retain-iq-ai-two.vercel.app/
- Backend API: https://retainiq-ai-bqa2.onrender.com
- API Documentation: https://retainiq-ai-bqa2.onrender.com/docs

### Deployment

- Frontend: Vercel
- Backend: Render
- Version Control: GitHub

Note: The backend uses free cloud hosting.
The initial request may take longer after inactivity.
Use synthetic or anonymized customer datasets only.

</div>
