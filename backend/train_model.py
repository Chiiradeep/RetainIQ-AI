
from pathlib import Path
from datetime import datetime, timezone

import json
import joblib
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import (
    OneHotEncoder,
    StandardScaler
)
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    roc_curve
)

from xgboost import XGBClassifier


# =====================================
# PROJECT PATHS
# =====================================

BASE_DIR = Path(__file__).resolve().parent

DATA_PATH = (
    BASE_DIR / "data" / "telco_churn.csv"
)

MODEL_DIR = BASE_DIR / "models"

MODEL_DIR.mkdir(
    parents=True,
    exist_ok=True
)

MODEL_PATH = MODEL_DIR / "best_model.joblib"

REPORT_PATH = MODEL_DIR / "model_report.json"

RANDOM_STATE = 42


# =====================================
# FEATURE CONFIGURATION
# =====================================

NUMERIC_FEATURES = [
    "tenure",
    "MonthlyCharges",
    "TotalCharges"
]

CATEGORICAL_FEATURES = [
    "gender",
    "SeniorCitizen",
    "Partner",
    "Dependents",
    "PhoneService",
    "MultipleLines",
    "InternetService",
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
    "Contract",
    "PaperlessBilling",
    "PaymentMethod"
]

FEATURES = (
    NUMERIC_FEATURES +
    CATEGORICAL_FEATURES
)

TARGET = "Churn"


# =====================================
# LOAD DATASET
# =====================================

def load_training_data():

    if not DATA_PATH.exists():

        raise FileNotFoundError(
            f"Dataset not found: {DATA_PATH}"
        )

    df = pd.read_csv(DATA_PATH)

    required = [
        "customerID",
        TARGET,
        *FEATURES
    ]

    missing = [
        column
        for column in required
        if column not in df.columns
    ]

    if missing:

        raise ValueError(
            f"Missing dataset columns: {missing}"
        )

    df = df.drop_duplicates(
        subset=["customerID"]
    ).copy()

    df = df[
        df[TARGET].isin(["Yes", "No"])
    ].copy()

    for column in NUMERIC_FEATURES:

        df[column] = pd.to_numeric(
            df[column],
            errors="coerce"
        )

    zero_tenure = (
        (df["tenure"] == 0)
        & df["TotalCharges"].isna()
    )

    df.loc[
        zero_tenure,
        "TotalCharges"
    ] = 0

    for column in CATEGORICAL_FEATURES:

        df[column] = df[column].map(
            lambda value: (
                str(value)
                if pd.notna(value)
                else np.nan
            )
        )

    X = df[FEATURES].copy()

    y = df[TARGET].map({
        "No": 0,
        "Yes": 1
    }).astype(int)

    return X, y


# =====================================
# PREPROCESSING PIPELINE
# =====================================

def create_preprocessor():

    numeric_pipeline = Pipeline([
        (
            "imputer",
            SimpleImputer(
                strategy="median"
            )
        ),
        (
            "scaler",
            StandardScaler()
        )
    ])

    categorical_pipeline = Pipeline([
        (
            "imputer",
            SimpleImputer(
                strategy="most_frequent"
            )
        ),
        (
            "encoder",
            OneHotEncoder(
                handle_unknown="ignore",
                sparse_output=False
            )
        )
    ])

    return ColumnTransformer([
        (
            "numeric",
            numeric_pipeline,
            NUMERIC_FEATURES
        ),
        (
            "categorical",
            categorical_pipeline,
            CATEGORICAL_FEATURES
        )
    ])


# =====================================
# MACHINE LEARNING MODELS
# =====================================

def get_models():

    return {

        "Logistic Regression":
            LogisticRegression(
                max_iter=2000,
                random_state=RANDOM_STATE
            ),

        "Random Forest":
            RandomForestClassifier(
                n_estimators=250,
                max_depth=12,
                min_samples_leaf=4,
                random_state=RANDOM_STATE,
                n_jobs=-1
            ),

        "XGBoost":
            XGBClassifier(
                n_estimators=250,
                max_depth=4,
                learning_rate=0.04,
                subsample=0.85,
                colsample_bytree=0.85,
                objective="binary:logistic",
                eval_metric="logloss",
                tree_method="hist",
                random_state=RANDOM_STATE,
                n_jobs=4
            )
    }


# =====================================
# MODEL EVALUATION
# =====================================

def evaluate_model(
    model,
    X,
    y
):

    probabilities = (
        model.predict_proba(X)[:, 1]
    )

    predictions = (
        probabilities >= 0.5
    ).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y,
        predictions,
        labels=[0, 1]
    ).ravel()

    fpr, tpr, _ = roc_curve(
        y,
        probabilities
    )

    return {

        "accuracy": round(
            float(
                accuracy_score(
                    y,
                    predictions
                )
            ), 4
        ),

        "precision": round(
            float(
                precision_score(
                    y,
                    predictions,
                    zero_division=0
                )
            ), 4
        ),

        "recall": round(
            float(
                recall_score(
                    y,
                    predictions,
                    zero_division=0
                )
            ), 4
        ),

        "f1_score": round(
            float(
                f1_score(
                    y,
                    predictions,
                    zero_division=0
                )
            ), 4
        ),

        "roc_auc": round(
            float(
                roc_auc_score(
                    y,
                    probabilities
                )
            ), 4
        ),

        "confusion_matrix": {
            "tn": int(tn),
            "fp": int(fp),
            "fn": int(fn),
            "tp": int(tp)
        },

        "roc_curve": [

            {
                "fpr": round(
                    float(x), 6
                ),

                "tpr": round(
                    float(y), 6
                )
            }

            for x, y in zip(fpr, tpr)
        ]
    }


# =====================================
# PREDICTION FORM SCHEMA
# =====================================

def build_schema(X_train):

    labels = {

        "tenure": "Tenure (months)",
        "MonthlyCharges": "Monthly charges ($)",
        "TotalCharges": "Total charges ($)",
        "gender": "Gender",
        "SeniorCitizen": "Senior citizen",
        "Partner": "Partner",
        "Dependents": "Dependents",
        "PhoneService": "Phone service",
        "MultipleLines": "Multiple lines",
        "InternetService": "Internet service",
        "OnlineSecurity": "Online security",
        "OnlineBackup": "Online backup",
        "DeviceProtection": "Device protection",
        "TechSupport": "Technical support",
        "StreamingTV": "Streaming TV",
        "StreamingMovies": "Streaming movies",
        "Contract": "Contract type",
        "PaperlessBilling": "Paperless billing",
        "PaymentMethod": "Payment method"
    }

    schema = []

    for column in NUMERIC_FEATURES:

        values = X_train[column].dropna()

        schema.append({

            "name": column,

            "label": labels[column],

            "type": "number",

            "default": round(
                float(values.median()), 2
            ),

            "min": 0,

            "step": (
                1 if column == "tenure"
                else 0.01
            )
        })

    for column in CATEGORICAL_FEATURES:

        values = X_train[
            column
        ].dropna()

        options = sorted(
            values.unique().tolist()
        )

        default = (
            values.mode().iloc[0]
        )

        schema.append({

            "name": column,

            "label": labels[column],

            "type": "select",

            "options": options,

            "default": default
        })

    return schema


# =====================================
# TRAIN MODELS
# =====================================

def train():

    print("\n" + "=" * 55)
    print("RETAINIQ AI - MODEL TRAINING")
    print("=" * 55)

    X, y = load_training_data()

    print(
        f"\nTotal customers: {len(X)}"
    )

    print(
        f"Input features: {len(FEATURES)}"
    )

    print(
        f"Churn rate: {y.mean() * 100:.2f}%"
    )

    # 60% training, 20% validation,
    # 20% independent testing

    X_train, X_temp, y_train, y_temp = (
        train_test_split(
            X,
            y,
            test_size=0.40,
            stratify=y,
            random_state=RANDOM_STATE
        )
    )

    X_val, X_test, y_val, y_test = (
        train_test_split(
            X_temp,
            y_temp,
            test_size=0.50,
            stratify=y_temp,
            random_state=RANDOM_STATE
        )
    )

    print(
        f"\nTraining: {len(X_train)}"
    )

    print(
        f"Validation: {len(X_val)}"
    )

    print(
        f"Testing: {len(X_test)}"
    )

    models = get_models()

    trained_models = {}

    results = []

    best_name = None

    best_auc = -1

    # Compare models on validation data

    for name, estimator in models.items():

        print(
            f"\nTraining {name}..."
        )

        pipeline = Pipeline([

            (
                "preprocessor",
                create_preprocessor()
            ),

            (
                "classifier",
                estimator
            )
        ])

        pipeline.fit(
            X_train,
            y_train
        )

        metrics = evaluate_model(
            pipeline,
            X_val,
            y_val
        )

        trained_models[name] = pipeline

        results.append({

            "name": name,

            **metrics
        })

        print(
            f"Accuracy: "
            f"{metrics['accuracy']:.4f}"
        )

        print(
            f"F1 Score: "
            f"{metrics['f1_score']:.4f}"
        )

        print(
            f"Validation ROC-AUC: "
            f"{metrics['roc_auc']:.4f}"
        )

        if metrics["roc_auc"] > best_auc:

            best_auc = metrics["roc_auc"]

            best_name = name

    best_model = trained_models[
        best_name
    ]

    # Evaluate only the selected model
    # on the independent test set

    test_results = evaluate_model(
        best_model,
        X_test,
        y_test
    )

    report = {

        "best_model": best_name,

        "selection_metric":
            "Validation ROC-AUC",

        "threshold": 0.5,

        "total_customers": int(len(X)),

        "feature_count": len(FEATURES),

        "training_records": int(
            len(X_train)
        ),

        "validation_records": int(
            len(X_val)
        ),

        "testing_records": int(
            len(X_test)
        ),

        "trained_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "models": results,

        "test_results": test_results,

        "schema": build_schema(
            X_train
        )
    }

    joblib.dump(
        best_model,
        MODEL_PATH
    )

    with open(
        REPORT_PATH,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            report,
            file,
            indent=2
        )

    print("\n" + "=" * 55)

    print(
        f"BEST MODEL: {best_name}"
    )

    print(
        f"Validation ROC-AUC: {best_auc:.4f}"
    )

    print(
        f"Test ROC-AUC: "
        f"{test_results['roc_auc']:.4f}"
    )

    print(
        f"Test Accuracy: "
        f"{test_results['accuracy']:.4f}"
    )

    print(
        f"\nModel saved: {MODEL_PATH}"
    )

    print(
        f"Report saved: {REPORT_PATH}"
    )

    print("\nTRAINING COMPLETED SUCCESSFULLY")

    print("=" * 55)


if __name__ == "__main__":

    train()
