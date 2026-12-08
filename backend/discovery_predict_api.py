
import numpy as np
import pandas as pd

from fastapi import APIRouter, Request, HTTPException
from starlette.concurrency import run_in_threadpool

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score
)

from train_model import FEATURES

from ml_api import (
    load_model,
    load_report,
    PredictionRequest
)

from explain_api import explain_customer

from discovery_api import (
    prepare_dataset,
    validate_feature_value,
    is_missing
)


router = APIRouter(
    prefix="/api/discovery",
    tags=["Custom Predictive Intelligence"]
)


# =====================================
# MODEL INPUT PREPARATION
# =====================================

def build_model_input(
    rows,
    schema,
    validation
):

    if not validation["prediction_ready"]:
        raise HTTPException(
            status_code=422,
            detail=(
                "Dataset validation failed. Resolve all "
                "required feature and data quality issues."
            )
        )

    mapping = validation["mapping"]

    records = []

    for row in rows:

        customer = {}

        for field in schema:

            feature = field["name"]

            value, issue = validate_feature_value(
                row[mapping[feature]],
                field
            )

            if issue:
                raise HTTPException(
                    status_code=422,
                    detail=f"Invalid feature: {feature}"
                )

            customer[feature] = (
                value
                if field["type"] == "number"
                else str(value)
            )

        records.append(customer)

    frame = pd.DataFrame(
        records,
        columns=FEATURES
    )

    return frame, records


# =====================================
# RISK CLASSIFICATION
# =====================================

def classify_risk(probability):

    if probability >= 0.70:
        return "High"

    if probability >= 0.30:
        return "Moderate"

    return "Low"


def tenure_group(tenure):

    if tenure <= 12:
        return "0-12 months"

    if tenure <= 24:
        return "13-24 months"

    if tenure <= 36:
        return "25-36 months"

    if tenure <= 48:
        return "37-48 months"

    if tenure <= 60:
        return "49-60 months"

    return "61-72 months"


# =====================================
# SEGMENT ANALYSIS
# =====================================

def group_analysis(customers, key):

    groups = {}

    for customer in customers:

        name = customer[key]

        if name not in groups:

            groups[name] = {
                "name": name,
                "customers": 0,
                "high_risk": 0,
                "moderate_risk": 0,
                "low_risk": 0,
                "score_sum": 0.0,
                "monthly_charges": 0.0,
                "weighted_exposure": 0.0,
                "observed_churned": 0
            }

        group = groups[name]

        group["customers"] += 1

        group["score_sum"] += customer[
            "churn_probability"
        ]

        group["monthly_charges"] += customer[
            "monthly_charge"
        ]

        group["weighted_exposure"] += customer[
            "weighted_exposure"
        ]

        group[
            customer["risk_level"].lower() + "_risk"
        ] += 1

        if customer["actual_churn"] == "Yes":
            group["observed_churned"] += 1

    results = []

    for group in groups.values():

        count = group["customers"]

        group["average_risk"] = round(
            group.pop("score_sum") / count, 2
        )

        group["monthly_charges"] = round(
            group["monthly_charges"], 2
        )

        group["weighted_exposure"] = round(
            group["weighted_exposure"], 2
        )

        results.append(group)

    return results


# =====================================
# OPTIONAL LABEL COMPARISON
# =====================================

def evaluate_uploaded_labels(
    actual,
    probabilities,
    threshold
):

    if actual is None:
        return None

    predictions = (
        probabilities >= threshold
    ).astype(int)

    return {
        "accuracy": float(
            accuracy_score(actual, predictions)
        ),
        "precision": float(
            precision_score(
                actual,
                predictions,
                zero_division=0
            )
        ),
        "recall": float(
            recall_score(
                actual,
                predictions,
                zero_division=0
            )
        ),
        "f1_score": float(
            f1_score(
                actual,
                predictions,
                zero_division=0
            )
        ),
        "roc_auc": (
            float(
                roc_auc_score(actual, probabilities)
            )
            if len(np.unique(actual)) == 2
            else None
        ),
        "records": len(actual),
        "notice": (
            "Descriptive agreement with uploaded labels. "
            "Not an independently verified test set."
        )
    }


# =====================================
# BATCH PREDICTION
# =====================================

def calculate_predictions(
    rows,
    schema,
    validation
):

    X, profiles = build_model_input(
        rows,
        schema,
        validation
    )

    model = load_model()
    report = load_report()

    probabilities = np.asarray(
        model.predict_proba(X)[:, 1],
        dtype=float
    )

    if not np.all(
        np.isfinite(probabilities)
        & (probabilities >= 0)
        & (probabilities <= 1)
    ):
        raise HTTPException(
            status_code=500,
            detail="The model returned invalid probabilities."
        )

    threshold = float(
        report.get("threshold", 0.5)
    )

    id_column = validation["customer_id_column"]
    target_column = validation["target"]["column"]

    has_target = validation["target"]["available"]

    actual = None

    if has_target:

        actual = np.array([
            1 if row[target_column].casefold()
            in {"yes", "1"}
            else 0
            for row in rows
        ])

    customers = []

    for index, profile in enumerate(profiles):

        probability = float(
            probabilities[index]
        )

        charge = float(
            profile["MonthlyCharges"]
        )

        tenure = int(
            profile["tenure"]
        )

        customer_id = (
            rows[index].get(id_column, "")
            if id_column
            else ""
        )

        if is_missing(customer_id):
            customer_id = f"ROW-{index + 1:05d}"

        actual_churn = None

        if actual is not None:
            actual_churn = (
                "Yes" if actual[index] == 1 else "No"
            )

        customers.append({
            "row_index": index,
            "customer_id": customer_id,
            "tenure": tenure,
            "tenure_group": tenure_group(tenure),
            "contract": profile["Contract"],
            "internet_service": profile["InternetService"],
            "payment_method": profile["PaymentMethod"],
            "monthly_charge": round(charge, 2),
            "churn_probability": round(
                probability * 100, 2
            ),
            "retention_probability": round(
                (1 - probability) * 100, 2
            ),
            "risk_level": classify_risk(probability),
            "prediction": (
                "Likely to churn"
                if probability >= threshold
                else "Likely to remain"
            ),
            "weighted_exposure": round(
                probability * charge, 2
            ),
            "actual_churn": actual_churn
        })

    customers.sort(
        key=lambda customer:
            customer["weighted_exposure"],
        reverse=True
    )

    # Risk metrics describe all uploaded records,
    # not a verified current active customer base.

    distribution = []

    for level in ["High", "Moderate", "Low"]:

        selected = [
            customer for customer in customers
            if customer["risk_level"] == level
        ]

        distribution.append({
            "name": level,
            "customers": len(selected),
            "weighted_exposure": round(
                sum(
                    customer["weighted_exposure"]
                    for customer in selected
                ), 2
            )
        })

    count = len(customers)

    summary = {
        "total_customers": count,
        "average_churn_probability": round(
            float(probabilities.mean()) * 100, 2
        ),
        "high_risk": distribution[0]["customers"],
        "moderate_risk": distribution[1]["customers"],
        "low_risk": distribution[2]["customers"],
        "average_tenure": round(
            float(X["tenure"].mean()), 2
        ),
        "average_monthly_charge": round(
            float(X["MonthlyCharges"].mean()), 2
        ),
        "total_monthly_charges": round(
            sum(
                customer["monthly_charge"]
                for customer in customers
            ), 2
        ),
        "weighted_revenue_exposure": round(
            sum(
                customer["weighted_exposure"]
                for customer in customers
            ), 2
        ),
        "observed_churn_rate": (
            round(float(actual.mean()) * 100, 2)
            if actual is not None
            else None
        ),
        "observed_churned": (
            int(actual.sum())
            if actual is not None
            else None
        ),
        "risk_distribution": distribution
    }

    contract_analysis = group_analysis(
        customers, "contract"
    )

    contract_analysis.sort(
        key=lambda group: group["weighted_exposure"],
        reverse=True
    )

    internet_analysis = group_analysis(
        customers, "internet_service"
    )

    tenure_analysis = group_analysis(
        customers, "tenure_group"
    )

    tenure_analysis.sort(
        key=lambda group:
            int(group["name"].split("-")[0])
    )

    insights = [
        {
            "title": "Customer risk concentration",
            "description": (
                f"{summary['high_risk']:,} of {count:,} "
                "uploaded records fall in the high-risk "
                "category using the existing model."
            )
        },
        {
            "title": "Revenue exposure",
            "description": (
                f"The dataset contains "
                f"${summary['weighted_revenue_exposure']:,.2f} "
                "in probability-weighted monthly charges."
            )
        }
    ]

    if contract_analysis:

        top_contract = contract_analysis[0]

        insights.append({
            "title": "Contract concentration",
            "description": (
                f"{top_contract['name']} has the largest "
                "weighted exposure among the contract "
                "segments in this dataset."
            )
        })

    return {
        "model": report["best_model"],
        "summary": summary,
        "customers": customers,
        "contract_analysis": contract_analysis,
        "internet_analysis": internet_analysis,
        "tenure_analysis": tenure_analysis,
        "evaluation": evaluate_uploaded_labels(
            actual,
            probabilities,
            threshold
        ),
        "insights": insights,
        "repaired_values": validation["quality"][
            "repaired_values"
        ],
        "methodology": (
            "Scores come from the existing telecom model. "
            "All uploaded records are scored, including "
            "historically churned records when present. "
            "Weighted exposure is an illustrative sum of "
            "score multiplied by monthly charge, not "
            "forecast revenue loss or verified active revenue."
        )
    }


# =====================================
# BATCH PREDICTION API
# =====================================

@router.post("/predict")
async def predict_dataset(
    request: Request,
    mapping: str | None = None,
    safe_clean: bool = False,
    confirmed: bool = False
):

    if not confirmed:
        raise HTTPException(
            status_code=422,
            detail="Confirm your feature mappings and units first."
        )

    rows, schema, validation = await prepare_dataset(
        request,
        mapping,
        safe_clean
    )

    return await run_in_threadpool(
        calculate_predictions,
        rows,
        schema,
        validation
    )


# =====================================
# INDIVIDUAL CUSTOM SHAP
# =====================================

def calculate_custom_explanation(
    rows,
    schema,
    validation,
    row_index
):

    if row_index < 0 or row_index >= len(rows):
        raise HTTPException(
            status_code=404,
            detail="Customer row was not found."
        )

    if not validation["prediction_ready"]:
        raise HTTPException(
            status_code=422,
            detail="The uploaded dataset is not prediction-ready."
        )

    _, profiles = build_model_input(
        [rows[row_index]],
        schema,
        validation
    )

    profile = profiles[0]

    explanation = explain_customer(
        PredictionRequest(
            customer=profile
        )
    )

    return {
        "row_index": row_index,
        "profile": profile,
        "explanation": explanation,
        "notice": (
            "SHAP explains how feature values influence "
            "the trained model score relative to its "
            "reference background, not causal effects."
        )
    }


@router.post("/explain/{row_index}")
async def explain_uploaded_customer(
    row_index: int,
    request: Request,
    mapping: str | None = None,
    safe_clean: bool = False,
    confirmed: bool = False
):

    if not confirmed:
        raise HTTPException(
            status_code=422,
            detail="Confirm the feature mappings first."
        )

    rows, schema, validation = await prepare_dataset(
        request,
        mapping,
        safe_clean
    )

    return await run_in_threadpool(
        calculate_custom_explanation,
        rows,
        schema,
        validation,
        row_index
    )
