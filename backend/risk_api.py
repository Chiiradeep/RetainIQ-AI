
from functools import lru_cache

import numpy as np
import pandas as pd

from fastapi import APIRouter, HTTPException

from train_model import (
    load_training_data,
    DATA_PATH
)

from ml_api import (
    load_model,
    load_report
)


router = APIRouter(
    prefix="/api/risk",
    tags=["Risk Intelligence"]
)


# =====================================
# RISK LEVEL CLASSIFICATION
# =====================================

def classify_risk(probability):

    if probability >= 0.70:

        return "High"

    elif probability >= 0.30:

        return "Moderate"

    return "Low"


# =====================================
# BATCH CUSTOMER RISK ANALYSIS
# =====================================

@lru_cache(maxsize=1)
def calculate_customer_risk():

    model = load_model()

    report = load_report()

    X, y = load_training_data()

    raw = pd.read_csv(DATA_PATH)

    raw = raw.drop_duplicates(
        subset=["customerID"]
    )

    # Use historically retained customers
    # as a simulated active customer base.

    active = X.loc[y == 0].copy()

    if active.empty:

        raise HTTPException(
            status_code=404,
            detail="No retained customer records found."
        )

    # Batch prediction using existing model.

    probabilities = model.predict_proba(
        active
    )[:, 1]

    customers = []

    for position, (index, row) in enumerate(
        active.iterrows()
    ):

        probability = float(
            probabilities[position]
        )

        monthly_charge = row[
            "MonthlyCharges"
        ]

        tenure = row["tenure"]

        if (
            pd.isna(monthly_charge)
            or not np.isfinite(monthly_charge)
            or monthly_charge < 0
        ):

            continue

        monthly_charge = float(
            monthly_charge
        )

        risk = classify_risk(
            probability
        )

        weighted_exposure = (
            probability * monthly_charge
        )

        customers.append({

            "customer_id": str(
                raw.loc[index, "customerID"]
            ),

            "gender": str(
                row["gender"]
            ),

            "tenure": (
                int(tenure)
                if pd.notna(tenure)
                and np.isfinite(tenure)
                else None
            ),

            "contract": str(
                row["Contract"]
            ),

            "internet_service": str(
                row["InternetService"]
            ),

            "payment_method": str(
                row["PaymentMethod"]
            ),

            "monthly_charge": round(
                monthly_charge, 2
            ),

            "churn_probability": round(
                probability * 100, 2
            ),

            "risk_level": risk,

            "weighted_exposure": round(
                weighted_exposure, 2
            )
        })

    # Prioritize by probability-weighted
    # monthly charge.

    customers.sort(

        key=lambda customer: (
            customer["weighted_exposure"]
        ),

        reverse=True
    )

    return {

        "model": report["best_model"],

        "source": (
            "Historical retained customers "
            "used as a simulated active base"
        ),

        "historical_retained_records": int(
            len(active)
        ),

        "excluded_records": int(
            len(active) - len(customers)
        ),

        "customers": customers
    }


# =====================================
# SUMMARY METRICS
# =====================================

def calculate_summary(customers):

    total = len(customers)

    high = [
        customer
        for customer in customers
        if customer["risk_level"] == "High"
    ]

    moderate = [
        customer
        for customer in customers
        if customer["risk_level"] == "Moderate"
    ]

    low = [
        customer
        for customer in customers
        if customer["risk_level"] == "Low"
    ]

    total_monthly_charges = sum(
        customer["monthly_charge"]
        for customer in customers
    )

    high_risk_charges = sum(
        customer["monthly_charge"]
        for customer in high
    )

    weighted_exposure = sum(
        customer["weighted_exposure"]
        for customer in customers
    )

    average_probability = (
        sum(
            customer["churn_probability"]
            for customer in customers
        ) / total
        if total else 0
    )

    return {

        "total_customers": total,

        "high_risk": len(high),

        "moderate_risk": len(moderate),

        "low_risk": len(low),

        "total_monthly_charges": round(
            total_monthly_charges, 2
        ),

        "high_risk_monthly_charges": round(
            high_risk_charges, 2
        ),

        "weighted_revenue_exposure": round(
            weighted_exposure, 2
        ),

        "average_churn_probability": round(
            average_probability, 2
        ),

        "risk_distribution": [

            {
                "name": "High",
                "customers": len(high),
                "monthly_charges": round(
                    high_risk_charges, 2
                ),
                "weighted_exposure": round(
                    sum(
                        c["weighted_exposure"]
                        for c in high
                    ), 2
                )
            },

            {
                "name": "Moderate",
                "customers": len(moderate),
                "monthly_charges": round(
                    sum(
                        c["monthly_charge"]
                        for c in moderate
                    ), 2
                ),
                "weighted_exposure": round(
                    sum(
                        c["weighted_exposure"]
                        for c in moderate
                    ), 2
                )
            },

            {
                "name": "Low",
                "customers": len(low),
                "monthly_charges": round(
                    sum(
                        c["monthly_charge"]
                        for c in low
                    ), 2
                ),
                "weighted_exposure": round(
                    sum(
                        c["weighted_exposure"]
                        for c in low
                    ), 2
                )
            }
        ]
    }


# =====================================
# CONTRACT REVENUE ANALYSIS
# =====================================

def contract_analysis(customers):

    results = []

    contracts = sorted({
        customer["contract"]
        for customer in customers
    })

    for contract in contracts:

        group = [
            customer
            for customer in customers
            if customer["contract"] == contract
        ]

        results.append({

            "name": contract,

            "customers": len(group),

            "high_risk": sum(
                customer["risk_level"] == "High"
                for customer in group
            ),

            "monthly_charges": round(
                sum(
                    customer["monthly_charge"]
                    for customer in group
                ), 2
            ),

            "weighted_exposure": round(
                sum(
                    customer["weighted_exposure"]
                    for customer in group
                ), 2
            )
        })

    return sorted(
        results,
        key=lambda item: item["weighted_exposure"],
        reverse=True
    )


# =====================================
# CUSTOMER FILTERING
# =====================================

def filter_customers(
    customers,
    risk="All",
    contract="All",
    search=""
):

    result = customers

    if risk != "All":

        result = [
            customer
            for customer in result
            if customer["risk_level"] == risk
        ]

    if contract != "All":

        result = [
            customer
            for customer in result
            if customer["contract"] == contract
        ]

    if search.strip():

        query = search.strip().lower()

        result = [
            customer
            for customer in result
            if query in customer[
                "customer_id"
            ].lower()
        ]

    return result


# =====================================
# RISK DASHBOARD ENDPOINT
# =====================================

@router.get("/dashboard")
def risk_dashboard(
    risk: str = "All",
    contract: str = "All",
    search: str = ""
):

    if risk not in [
        "All",
        "High",
        "Moderate",
        "Low"
    ]:

        raise HTTPException(
            status_code=422,
            detail="Invalid risk level."
        )

    data = calculate_customer_risk()

    all_customers = data["customers"]

    customers = filter_customers(
        all_customers,
        risk,
        contract,
        search
    )

    return {

        "model": data["model"],

        "source": data["source"],

        "historical_retained_records":
            data["historical_retained_records"],

        "excluded_records":
            data["excluded_records"],

        "summary": calculate_summary(
            customers
        ),

        "overall_summary": calculate_summary(
            all_customers
        ),

        "contract_analysis": contract_analysis(
            customers
        ),

        "filters": {

            "contracts": sorted({
                customer["contract"]
                for customer in all_customers
            })
        },

        "customers": customers
    }


# =====================================
# RISK SUMMARY ENDPOINT
# =====================================

@router.get("/summary")
def risk_summary():

    data = calculate_customer_risk()

    return {

        "model": data["model"],

        "source": data["source"],

        **calculate_summary(
            data["customers"]
        )
    }


# =====================================
# INDIVIDUAL CUSTOMER ENDPOINT
# =====================================

@router.get("/customer/{customer_id}")
def get_customer(customer_id: str):

    data = calculate_customer_risk()

    for customer in data["customers"]:

        if customer["customer_id"] == customer_id:

            return customer

    raise HTTPException(
        status_code=404,
        detail="Customer not found."
    )
