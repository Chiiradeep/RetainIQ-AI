
from functools import lru_cache
from math import isfinite

import pandas as pd

from fastapi import APIRouter, HTTPException, Query

from train_model import (
    load_training_data,
    DATA_PATH
)

from ml_api import (
    load_report,
    PredictionRequest
)

from risk_api import calculate_customer_risk

from explain_api import explain_customer


router = APIRouter(
    prefix="/api/retention",
    tags=["Retention Strategy"]
)


# =====================================
# CUSTOMER PROFILE LOOKUP
# =====================================

@lru_cache(maxsize=1)
def get_profiles():

    X, y = load_training_data()

    raw = pd.read_csv(DATA_PATH)

    raw = raw.drop_duplicates(
        subset=["customerID"]
    )

    profiles = {}

    for index, row in X.iterrows():

        customer_id = str(
            raw.loc[index, "customerID"]
        )

        profiles[customer_id] = row.to_dict()

    return profiles


# =====================================
# CUSTOMER VALIDATION FOR SHAP
# =====================================

def prepare_customer(profile):

    report = load_report()

    customer = {}

    substituted = []

    for field in report["schema"]:

        name = field["name"]

        value = profile.get(name)

        if field["type"] == "number":

            try:

                value = float(value)

                valid = (
                    isfinite(value)
                    and value >= 0
                )

                if name == "tenure":

                    valid = (
                        valid
                        and value.is_integer()
                    )

            except (TypeError, ValueError):

                valid = False

        else:

            valid = (
                pd.notna(value)
                and str(value) in field["options"]
            )

            if valid:

                value = str(value)

        if not valid:

            value = field["default"]

            substituted.append(name)

        customer[name] = value

    return customer, substituted


# =====================================
# RETENTION RECOMMENDATION RULES
# =====================================

def generate_recommendations(
    profile,
    customer,
    contributions=None
):

    recommendations = []

    positive_features = {

        item["feature"]: item["contribution"]

        for item in (contributions or [])

        if item["contribution"] > 0

    }


    def add_action(
        category,
        title,
        description,
        feature,
        channel
    ):

        contribution = positive_features.get(
            feature
        )

        recommendations.append({

            "category": category,

            "title": title,

            "description": description,

            "feature": feature,

            "channel": channel,

            "shap_contribution": contribution,

            "shap_supported": (
                contribution is not None
            )

        })


    # Contract strategy

    if profile.get("Contract") == "Month-to-month":

        add_action(

            "Loyalty",

            "Flexible loyalty offer",

            (
                "Offer an optional long-term "
                "subscription with transparent "
                "pricing and suitable benefits."
            ),

            "Contract",

            "Email or customer success call"

        )


    # Early customer lifecycle

    tenure = profile.get("tenure")

    if pd.notna(tenure) and float(tenure) <= 12:

        add_action(

            "Onboarding",

            "Early customer engagement",

            (
                "Schedule an onboarding follow-up, "
                "review customer expectations and "
                "provide guidance on available services."
            ),

            "tenure",

            "Welcome call or email"

        )


    # Technical support

    if profile.get("TechSupport") == "No":

        add_action(

            "Service",

            "Proactive technical assistance",

            (
                "Check whether the customer has "
                "unresolved technical problems and "
                "offer appropriate support."
            ),

            "TechSupport",

            "Customer support call"

        )


    # Internet service review

    if profile.get("InternetService") == "Fiber optic":

        add_action(

            "Service",

            "Internet experience review",

            (
                "Ask about network reliability, "
                "service quality and satisfaction. "
                "Investigate any reported issues."
            ),

            "InternetService",

            "Service satisfaction survey"

        )


    # Subscription pricing

    if customer["monthly_charge"] >= 75:

        add_action(

            "Pricing",

            "Subscription value review",

            (
                "Review current plan usage, pricing "
                "and available alternatives. Offer "
                "a suitable plan if the customer agrees."
            ),

            "MonthlyCharges",

            "Account review"

        )


    # Online security

    if profile.get("OnlineSecurity") == "No":

        add_action(

            "Service",

            "Optional security assistance",

            (
                "Explain available security services "
                "and assess whether the customer "
                "would benefit from them."
            ),

            "OnlineSecurity",

            "Email or support consultation"

        )


    # Payment experience

    if profile.get("PaymentMethod") == "Electronic check":

        add_action(

            "Billing",

            "Billing experience review",

            (
                "Check for billing difficulties and "
                "explain alternative payment methods "
                "without requiring a switch."
            ),

            "PaymentMethod",

            "Billing support"

        )


    # General engagement

    if not recommendations:

        add_action(

            "Engagement",

            "Customer satisfaction check",

            (
                "Collect feedback, review customer "
                "needs and resolve any outstanding "
                "service concerns."
            ),

            None,

            "Customer feedback survey"

        )


    # Prefer actions linked to positive
    # SHAP contributions when available.

    recommendations.sort(

        key=lambda item: (

            item["shap_supported"],

            item["shap_contribution"] or 0

        ),

        reverse=True

    )

    return recommendations[:5]


# =====================================
# RETENTION PRIORITY
# =====================================

def get_priority(customer):

    if customer["risk_level"] == "High":

        return "Immediate"

    if customer["risk_level"] == "Moderate":

        return "Proactive"

    return "Monitor"


# =====================================
# CAMPAIGN CUSTOMER SELECTION
# =====================================

@router.get("/campaign")
def campaign(

    risk: str = "High",

    contract: str = "All",

    limit: int = Query(
        default=50,
        ge=1,
        le=500
    )

):

    if risk not in [
        "All",
        "High",
        "Moderate",
        "Low"
    ]:

        raise HTTPException(
            status_code=422,
            detail="Invalid risk category."
        )

    data = calculate_customer_risk()

    profiles = get_profiles()

    customers = [

        customer

        for customer in data["customers"]

        if (

            risk == "All"

            or customer["risk_level"] == risk

        )

        and (

            contract == "All"

            or customer["contract"] == contract

        )

    ]

    customers.sort(

        key=lambda item: item["weighted_exposure"],

        reverse=True

    )

    selected = customers[:limit]

    results = []

    for customer in selected:

        profile = profiles.get(
            customer["customer_id"],
            {}
        )

        recommendations = generate_recommendations(

            profile,

            customer

        )

        results.append({

            **customer,

            "priority": get_priority(customer),

            "recommendations": recommendations,

            "primary_action": (
                recommendations[0]["title"]
            )

        })


    strategy_counts = {}

    for customer in results:

        category = customer[
            "recommendations"
        ][0]["category"]

        strategy_counts[category] = (

            strategy_counts.get(category, 0)

            + 1

        )


    return {

        "model": data["model"],

        "matching_customers": len(customers),

        "selected_customers": len(results),

        "total_monthly_charges": round(

            sum(
                customer["monthly_charge"]
                for customer in results
            ), 2

        ),

        "weighted_exposure": round(

            sum(
                customer["weighted_exposure"]
                for customer in results
            ), 2

        ),

        "average_churn_score": round(

            sum(
                customer["churn_probability"]
                for customer in results
            ) / len(results)

            if results else 0,

            2

        ),

        "strategies": [

            {
                "name": category,
                "customers": count
            }

            for category, count
            in strategy_counts.items()

        ],

        "customers": results,

        "method": "Rule-based retention planning",

        "notice": (

            "Recommendations are generated from "
            "customer characteristics and model "
            "risk scores. They are proposed actions "
            "requiring human review."

        )

    }


# =====================================
# INDIVIDUAL SHAP ACTION PLAN
# =====================================

@router.get("/customer/{customer_id}")
def customer_strategy(

    customer_id: str,

    use_shap: bool = True

):

    data = calculate_customer_risk()

    customer = next(

        (

            item

            for item in data["customers"]

            if item["customer_id"] == customer_id

        ),

        None

    )

    if customer is None:

        raise HTTPException(

            status_code=404,

            detail="Customer not found."

        )

    profile = get_profiles().get(customer_id)

    if profile is None:

        raise HTTPException(

            status_code=404,

            detail="Customer profile not found."

        )

    explanation = None

    substituted = []

    if use_shap:

        validated, substituted = prepare_customer(
            profile
        )

        explanation = explain_customer(

            PredictionRequest(

                customer=validated

            )

        )


    recommendations = generate_recommendations(

        profile,

        customer,

        explanation["contributions"]
        if explanation else None

    )


    return {

        "customer": customer,

        "priority": get_priority(customer),

        "recommendations": recommendations,

        "explanation": explanation,

        "substituted_features": substituted,

        "method": (

            "SHAP-informed business rules"

            if explanation

            else "Rule-based recommendations"

        ),

        "notice": (

            "SHAP describes model contributions, "
            "not the causal effect of interventions. "
            "Recommendations must be reviewed "
            "before customer contact."

        )

    }
