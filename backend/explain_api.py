
from functools import lru_cache
from threading import Lock

import numpy as np
import pandas as pd
import shap

from fastapi import APIRouter, HTTPException
from sklearn.model_selection import train_test_split

from train_model import (
    load_training_data,
    FEATURES,
    NUMERIC_FEATURES,
    CATEGORICAL_FEATURES,
    RANDOM_STATE
)

from ml_api import (
    load_model,
    load_report,
    PredictionRequest,
    predict
)


router = APIRouter(
    prefix="/api/explain",
    tags=["Explainable AI"]
)


BACKGROUND_SIZE = 20
GLOBAL_SAMPLE_SIZE = 40

# Five complete forward/reverse permutations
MAX_EVALS = 5 * (2 * len(FEATURES) + 1)

EXPLAIN_LOCK = Lock()


# =====================================
# PREPARE SHAP CONTEXT
# =====================================

@lru_cache(maxsize=1)
def get_context():

    model = load_model()
    report = load_report()

    X, y = load_training_data()

    X_train, X_temp, y_train, y_temp = (
        train_test_split(
            X,
            y,
            test_size=0.40,
            stratify=y,
            random_state=RANDOM_STATE
        )
    )

    _, X_test, _, _ = train_test_split(
        X_temp,
        y_temp,
        test_size=0.50,
        stratify=y_temp,
        random_state=RANDOM_STATE
    )

    categories = {
        field["name"]: field["options"]
        for field in report["schema"]
        if field["type"] == "select"
    }

    labels = {
        field["name"]: field["label"]
        for field in report["schema"]
    }


    # Encode raw customer data into a
    # numeric representation for SHAP.

    def encode(frame):

        result = pd.DataFrame(
            index=frame.index
        )

        for name in NUMERIC_FEATURES:

            result[name] = pd.to_numeric(
                frame[name],
                errors="coerce"
            )

        for name in CATEGORICAL_FEATURES:

            mapping = {
                value: index
                for index, value
                in enumerate(categories[name])
            }

            result[name] = (
                frame[name]
                .map(mapping)
                .fillna(-1)
                .astype(float)
            )

        return result[FEATURES].to_numpy(
            dtype=float
        )


    # Convert the numeric representation
    # back into the original feature format.

    def decode(values):

        array = np.atleast_2d(
            np.asarray(values)
        )

        frame = pd.DataFrame(
            array,
            columns=FEATURES
        )

        for name in CATEGORICAL_FEATURES:

            reverse_mapping = {
                index: value
                for index, value
                in enumerate(categories[name])
            }

            frame[name] = frame[name].map(
                reverse_mapping
            )

        return frame[FEATURES]


    # Explain only the probability
    # of the positive class: churn.

    def probability_function(values):

        frame = decode(values)

        return model.predict_proba(
            frame
        )[:, 1]


    # Training-only background sample

    background = X_train.sample(
        n=min(
            BACKGROUND_SIZE,
            len(X_train)
        ),
        random_state=RANDOM_STATE
    )

    masker = shap.maskers.Independent(
        encode(background),
        max_samples=BACKGROUND_SIZE
    )

    explainer = shap.Explainer(
        probability_function,
        masker,
        algorithm="permutation",
        feature_names=FEATURES,
        seed=RANDOM_STATE
    )

    return {
        "model": model,
        "report": report,
        "explainer": explainer,
        "encode": encode,
        "labels": labels,
        "test_data": X_test,
        "background_size": len(background)
    }


# =====================================
# GLOBAL SHAP FEATURE IMPORTANCE
# =====================================

@lru_cache(maxsize=1)
def calculate_global_importance():

    context = get_context()

    test_data = context["test_data"]

    sample = test_data.sample(
        n=min(
            GLOBAL_SAMPLE_SIZE,
            len(test_data)
        ),
        random_state=RANDOM_STATE
    )

    encoded = context["encode"](
        sample
    )

    with EXPLAIN_LOCK:

        explanation = context["explainer"](
            encoded,
            max_evals=MAX_EVALS,
            silent=True
        )

    values = np.asarray(
        explanation.values
    )

    importance = np.mean(
        np.abs(values),
        axis=0
    )

    results = []

    for name, score in zip(
        FEATURES,
        importance
    ):

        results.append({
            "feature": name,

            "label": context["labels"][name],

            "importance": round(
                float(score) * 100,
                4
            )
        })

    results.sort(
        key=lambda item: item["importance"],
        reverse=True
    )

    return {

        "model": context["report"][
            "best_model"
        ],

        "method": "Permutation SHAP",

        "sample_size": int(len(sample)),

        "background_size":
            context["background_size"],

        "unit": "percentage points",

        "features": results
    }


# =====================================
# GLOBAL EXPLANATION ENDPOINT
# =====================================

@router.get("/global")
def global_explanation():

    return calculate_global_importance()


# =====================================
# INDIVIDUAL CUSTOMER EXPLANATION
# =====================================

@router.post("/customer")
def explain_customer(
    request: PredictionRequest
):

    # Reuse the existing prediction
    # validation logic from Milestone 3.

    prediction = predict(request)

    context = get_context()

    customer = request.customer

    validated = {}

    for field in context["report"]["schema"]:

        name = field["name"]

        if field["type"] == "number":

            validated[name] = float(
                customer[name]
            )

        else:

            validated[name] = str(
                customer[name]
            )

    frame = pd.DataFrame([
        validated
    ])[FEATURES]

    encoded = context["encode"](
        frame
    )

    with EXPLAIN_LOCK:

        explanation = context["explainer"](
            encoded,
            max_evals=MAX_EVALS,
            silent=True
        )

    shap_values = np.asarray(
        explanation.values
    )[0]

    base_value = float(
        np.asarray(
            explanation.base_values
        ).reshape(-1)[0]
    )

    probability = float(

        context["model"].predict_proba(
            frame
        )[0, 1]
    )

    reconstructed = (
        base_value +
        float(np.sum(shap_values))
    )

    error = abs(
        reconstructed - probability
    )

    if error > 0.0001:

        raise HTTPException(
            status_code=500,
            detail=(
                "SHAP explanation failed "
                "the additivity check."
            )
        )

    contributions = []

    for name, score in zip(
        FEATURES,
        shap_values
    ):

        label = context["labels"][name]

        feature_value = validated[name]

        if name == "SeniorCitizen":

            feature_value = (
                "Yes"
                if feature_value == "1"
                else "No"
            )

        contribution = float(score) * 100

        direction = (

            "Increases churn score"

            if contribution > 0.00001

            else "Decreases churn score"

            if contribution < -0.00001

            else "Neutral"
        )

        contributions.append({

            "feature": name,

            "label": label,

            "value": feature_value,

            "contribution": round(
                contribution,
                4
            ),

            "direction": direction
        })

    contributions.sort(
        key=lambda item: abs(
            item["contribution"]
        ),
        reverse=True
    )

    risk_drivers = [

        item for item in contributions
        if item["contribution"] > 0

    ][:5]

    protective_factors = [

        item for item in contributions
        if item["contribution"] < 0

    ][:5]

    return {

        **prediction,

        "method": "Permutation SHAP",

        "baseline_probability": round(
            base_value * 100,
            4
        ),

        "explained_probability": round(
            probability * 100,
            4
        ),

        "reconstructed_probability": round(
            reconstructed * 100,
            4
        ),

        "positive_contribution": round(
            float(
                shap_values[
                    shap_values > 0
                ].sum()
            ) * 100,
            4
        ),

        "negative_contribution": round(
            float(
                shap_values[
                    shap_values < 0
                ].sum()
            ) * 100,
            4
        ),

        "additivity_error": round(
            error * 100,
            8
        ),

        "background_size":
            context["background_size"],

        "contributions": contributions,

        "risk_drivers": risk_drivers,

        "protective_factors":
            protective_factors
    }


# =====================================
# EXPLAINABILITY INFORMATION
# =====================================

@router.get("/info")
def explanation_info():

    report = load_report()

    return {

        "status": "available",

        "model": report["best_model"],

        "method": "Permutation SHAP",

        "feature_count": len(FEATURES),

        "background_size": BACKGROUND_SIZE,

        "global_sample_size":
            GLOBAL_SAMPLE_SIZE,

        "output_unit":
            "Probability percentage points",

        "approximate": True
    }
