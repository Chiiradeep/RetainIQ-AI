
from pathlib import Path
from functools import lru_cache
from math import isfinite

import json
import joblib
import pandas as pd

from fastapi import (
    APIRouter,
    HTTPException
)

from pydantic import BaseModel


router = APIRouter(
    prefix="/api/ml",
    tags=["Machine Learning"]
)


BASE_DIR = Path(
    __file__
).resolve().parent

MODEL_PATH = (
    BASE_DIR
    / "models"
    / "best_model.joblib"
)

REPORT_PATH = (
    BASE_DIR
    / "models"
    / "model_report.json"
)


# =====================================
# LOAD SAVED MODEL
# =====================================

@lru_cache(maxsize=1)
def load_model():

    if not MODEL_PATH.exists():

        raise HTTPException(
            status_code=503,
            detail=(
                "Model has not been trained. "
                "Run python train_model.py first."
            )
        )

    return joblib.load(
        MODEL_PATH
    )


# =====================================
# LOAD MODEL REPORT
# =====================================

@lru_cache(maxsize=1)
def load_report():

    if not REPORT_PATH.exists():

        raise HTTPException(
            status_code=503,
            detail="Model report not found."
        )

    with open(
        REPORT_PATH,
        "r",
        encoding="utf-8"
    ) as file:

        return json.load(file)


# =====================================
# PREDICTION REQUEST
# =====================================

class PredictionRequest(BaseModel):

    customer: dict


# =====================================
# MODEL PERFORMANCE API
# =====================================

@router.get("/performance")
def performance():

    report = load_report()

    return report


# =====================================
# MODEL SCHEMA API
# =====================================

@router.get("/schema")
def schema():

    report = load_report()

    return {
        "features": report["schema"]
    }


# =====================================
# PREDICTION API
# =====================================

@router.post("/predict")
def predict(
    request: PredictionRequest
):

    model = load_model()

    report = load_report()

    customer = request.customer

    validated = {}

    for field in report["schema"]:

        name = field["name"]

        if name not in customer:

            raise HTTPException(
                status_code=422,
                detail=(
                    f"Missing feature: {name}"
                )
            )

        value = customer[name]

        if field["type"] == "number":

            try:

                value = float(value)

            except (
                ValueError,
                TypeError
            ):

                raise HTTPException(
                    status_code=422,
                    detail=(
                        f"Invalid value for {name}"
                    )
                )

            if (
                not isfinite(value)
                or value < 0
            ):

                raise HTTPException(
                    status_code=422,
                    detail=(
                        f"{name} must be "
                        "a finite non-negative number"
                    )
                )

            if (
                name == "tenure"
                and not value.is_integer()
            ):

                raise HTTPException(
                    status_code=422,
                    detail=(
                        "Tenure must be a whole number"
                    )
                )

        else:

            value = str(value)

            if value not in field["options"]:

                raise HTTPException(
                    status_code=422,
                    detail=(
                        f"Invalid category for {name}"
                    )
                )

        validated[name] = value

    customer_df = pd.DataFrame([
        validated
    ])

    probability = float(

        model.predict_proba(
            customer_df
        )[0, 1]
    )

    # Illustrative risk bands

    if probability >= 0.70:

        risk = "High"

    elif probability >= 0.30:

        risk = "Moderate"

    else:

        risk = "Low"

    prediction = (

        "Likely to churn"

        if probability >= report["threshold"]

        else "Likely to remain"
    )

    return {

        "model": report["best_model"],

        "churn_probability": round(
            probability * 100,
            2
        ),

        "retention_probability": round(
            (1 - probability) * 100,
            2
        ),

        "prediction": prediction,

        "risk_level": risk,

        "classification_threshold":
            report["threshold"]
    }
