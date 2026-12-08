"""Stateless retention planning for validated uploaded telecom CSVs."""
from collections import Counter

from fastapi import APIRouter, HTTPException, Query, Request
from starlette.concurrency import run_in_threadpool

from discovery_api import prepare_dataset
from discovery_predict_api import (
    build_model_input, calculate_predictions, calculate_custom_explanation,
)
from retention_api import generate_recommendations, get_priority

router = APIRouter(prefix="/api/discovery", tags=["Custom Retention Intelligence"])
NOTICE = (
    "Rule-based suggestions require human review. SHAP explains model scores, "
    "not intervention effects. Known historically churned records are excluded; "
    "other records are only a potential active audience, not verified active customers. "
    "Weighted exposure and campaign scenarios are not validated revenue forecasts."
)


def eligible_customers(customers, risk, contract):
    if risk not in {"All", "High", "Moderate", "Low"}:
        raise HTTPException(422, "Invalid risk level.")
    return sorted(
        (c for c in customers if c["actual_churn"] != "Yes"
         and (risk == "All" or c["risk_level"] == risk)
         and (contract == "All" or c["contract"] == contract)),
        key=lambda c: (-c["weighted_exposure"], c["row_index"]),
    )


def calculate_campaign(rows, schema, validation, risk="High", contract="All", limit=50):
    if not 1 <= limit <= 500:
        raise HTTPException(422, "Campaign size must be between 1 and 500.")
    prediction = calculate_predictions(rows, schema, validation)
    _, profiles = build_model_input(rows, schema, validation)
    all_customers = prediction["customers"]
    eligible = eligible_customers(all_customers, risk, contract)
    selected = []
    for customer in eligible[:limit]:
        actions = generate_recommendations(profiles[customer["row_index"]], customer)
        selected.append({**customer, "priority": get_priority(customer),
                         "recommendations": actions, "primary_action": actions[0]["title"]})
    counts = Counter(c["recommendations"][0]["category"] for c in selected)
    return {
        "model": prediction["model"], "matching_customers": len(eligible),
        "selected_customers": len(selected),
        "excluded_churned": sum(c["actual_churn"] == "Yes" for c in all_customers),
        "labels_available": validation["target"]["available"],
        "weighted_exposure": round(sum(c["weighted_exposure"] for c in selected), 2),
        "total_monthly_charges": round(sum(c["monthly_charge"] for c in selected), 2),
        "average_churn_score": round(sum(c["churn_probability"] for c in selected) / len(selected), 2) if selected else None,
        "strategies": [{"name": k, "customers": v} for k, v in counts.most_common()],
        "customers": selected, "notice": NOTICE,
    }


def calculate_action_plan(rows, schema, validation, row_index):
    if not 0 <= row_index < len(rows):
        raise HTTPException(404, "Customer row not found.")
    # Use original validated row index, never a sorted table position or customer ID.
    prediction = calculate_predictions(rows, schema, validation)
    customer = next(c for c in prediction["customers"] if c["row_index"] == row_index)
    if customer["actual_churn"] == "Yes":
        raise HTTPException(422, "Known churned customers are excluded from retention planning.")
    detail = calculate_custom_explanation(rows, schema, validation, row_index)
    explanation = detail["explanation"]
    if abs(float(explanation["explained_probability"]) - customer["churn_probability"]) > 0.05:
        raise HTTPException(500, "Batch and explained model scores do not agree.")
    actions = generate_recommendations(detail["profile"], customer, explanation["contributions"])
    return {"customer": customer, "priority": get_priority(customer),
            "recommendations": actions, "explanation": explanation, "notice": NOTICE}


@router.post("/campaign")
async def uploaded_campaign(request: Request, mapping: str | None = None,
                            safe_clean: bool = False, confirmed: bool = False,
                            risk: str = "High", contract: str = "All",
                            limit: int = Query(50, ge=1, le=500)):
    if not confirmed:
        raise HTTPException(422, "Confirm your feature mappings first.")
    rows, schema, validation = await prepare_dataset(request, mapping, safe_clean)
    return await run_in_threadpool(calculate_campaign, rows, schema, validation, risk, contract, limit)


@router.post("/strategy/{row_index}")
async def uploaded_strategy(row_index: int, request: Request, mapping: str | None = None,
                            safe_clean: bool = False, confirmed: bool = False):
    if not confirmed:
        raise HTTPException(422, "Confirm your feature mappings first.")
    rows, schema, validation = await prepare_dataset(request, mapping, safe_clean)
    return await run_in_threadpool(calculate_action_plan, rows, schema, validation, row_index)
