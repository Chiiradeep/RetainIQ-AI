
from fastapi import APIRouter, Query, HTTPException

from main import (
    load_dataset,
    calculate_overview,
    grouped_analysis
)

from risk_api import (
    calculate_customer_risk,
    calculate_summary,
    contract_analysis
)

from ml_api import load_report


router = APIRouter(
    prefix="/api/dashboard",
    tags=["Executive Intelligence"]
)


# =====================================
# CUSTOMER RISK HEATMAP
# =====================================

def build_heatmap(customers):

    contracts = [
        "Month-to-month",
        "One year",
        "Two year"
    ]

    services = [
        "DSL",
        "Fiber optic",
        "No"
    ]

    cells = []

    for contract in contracts:

        for service in services:

            group = [
                customer
                for customer in customers

                if customer["contract"] == contract

                and customer["internet_service"]
                == service
            ]

            count = len(group)

            average_risk = (

                sum(
                    customer["churn_probability"]
                    for customer in group
                ) / count

                if count else None
            )

            exposure = sum(
                customer["weighted_exposure"]
                for customer in group
            )

            cells.append({

                "contract": contract,

                "service": service,

                "customers": count,

                "average_risk": (

                    round(average_risk, 2)

                    if average_risk is not None

                    else None
                ),

                "weighted_exposure": round(
                    exposure, 2
                )
            })

    return {

        "contracts": contracts,

        "services": services,

        "cells": cells

    }


# =====================================
# TENURE SEGMENT ANALYSIS
# =====================================

def build_tenure_analysis(customers):

    groups = [

        ("0-12 months", 0, 12),

        ("13-24 months", 13, 24),

        ("25-36 months", 25, 36),

        ("37-48 months", 37, 48),

        ("49-60 months", 49, 60),

        ("61+ months", 61, float("inf"))

    ]

    results = []

    for label, minimum, maximum in groups:

        group = [

            customer

            for customer in customers

            if customer["tenure"] is not None

            and minimum <= customer["tenure"] <= maximum

        ]

        summary = calculate_summary(group)

        results.append({

            "name": label,

            "customers": len(group),

            "high_risk": summary["high_risk"],

            "moderate_risk": summary["moderate_risk"],

            "low_risk": summary["low_risk"],

            "average_risk": (

                summary["average_churn_probability"]

                if group else None

            ),

            "weighted_exposure":

                summary["weighted_revenue_exposure"]

        })

    return results


# =====================================
# CUSTOMER PORTFOLIO SAMPLE
# =====================================

def build_portfolio(customers):

    # Evenly sample the sorted customer list
    # to limit browser rendering workload.

    maximum_points = 600

    if len(customers) > maximum_points:

        positions = [

            int(
                i * (len(customers) - 1)
                / (maximum_points - 1)
            )

            for i in range(maximum_points)

        ]

        sampled = [
            customers[index]
            for index in positions
        ]

    else:

        sampled = customers

    return [

        {

            "customer_id":

                customer["customer_id"],

            "monthly_charge":

                customer["monthly_charge"],

            "churn_probability":

                customer["churn_probability"],

            "risk_level":

                customer["risk_level"],

            "weighted_exposure":

                customer["weighted_exposure"]

        }

        for customer in sampled

    ]


# =====================================
# EXECUTIVE BUSINESS INSIGHTS
# =====================================

def build_insights(customers, summary):

    if not customers:

        return [{

            "title": "No matching customers",

            "description": (
                "Adjust the filters to explore "
                "another customer segment."
            )

        }]

    insights = []

    high_share = (
        summary["high_risk"]
        / summary["total_customers"]
        * 100
    )

    insights.append({

        "title": "Risk concentration",

        "description": (

            f"{summary['high_risk']} customers "
            f"({high_share:.2f}%) in the selected "
            f"simulated active segment have "
            f"churn scores of at least 70%."

        )

    })

    contracts = contract_analysis(customers)

    if contracts:

        top = contracts[0]

        insights.append({

            "title": "Revenue concentration",

            "description": (

                f"{top['name']} customers account "
                f"for ${top['weighted_exposure']:,.2f} "
                f"in probability-weighted monthly "
                f"charges, the highest contract "
                f"exposure within this selection."

            )

        })

    tenure_groups = [

        group

        for group in build_tenure_analysis(customers)

        if group["customers"] >= 20

    ]

    if tenure_groups:

        top_tenure = max(

            tenure_groups,

            key=lambda group: group["average_risk"]

        )

        insights.append({

            "title": "Customer lifecycle",

            "description": (

                f"The {top_tenure['name']} segment "
                f"has an average model churn score "
                f"of {top_tenure['average_risk']:.2f}% "
                f"among tenure groups with at least "
                f"20 customer records."

            )

        })

    return insights


# =====================================
# EXECUTIVE DASHBOARD ENDPOINT
# =====================================

@router.get("/executive")
def executive_dashboard(

    contract: str = "All",

    internet: str = "All",

    min_tenure: int = Query(
        default=0,
        ge=0
    ),

    max_tenure: int = Query(
        default=72,
        ge=0
    )

):

    if min_tenure > max_tenure:

        raise HTTPException(

            status_code=422,

            detail=(
                "Minimum tenure cannot exceed "
                "maximum tenure."
            )

        )

    historical, _ = load_dataset()

    risk_data = calculate_customer_risk()

    report = load_report()

    # Filter historical records separately
    # from the simulated active customer base.

    filtered = historical.copy()

    if contract != "All":

        filtered = filtered[
            filtered["Contract"] == contract
        ]

    if internet != "All":

        filtered = filtered[
            filtered["InternetService"] == internet
        ]

    filtered = filtered[

        filtered["tenure"].between(

            min_tenure,

            max_tenure

        )

    ]

    # Filter simulated active customers.

    customers = []

    for customer in risk_data["customers"]:

        if (

            contract != "All"

            and customer["contract"] != contract

        ):

            continue

        if (

            internet != "All"

            and customer["internet_service"] != internet

        ):

            continue

        tenure = customer["tenure"]

        if (

            tenure is None

            or tenure < min_tenure

            or tenure > max_tenure

        ):

            continue

        customers.append(customer)

    summary = calculate_summary(customers)

    return {

        "historical_overview":

            calculate_overview(filtered),

        "risk_summary": summary,

        "historical_contract_analysis":

            grouped_analysis(
                filtered,
                "Contract"
            ),

        "historical_service_analysis":

            grouped_analysis(
                filtered,
                "InternetService"
            ),

        "contract_revenue":

            contract_analysis(customers),

        "heatmap":

            build_heatmap(customers),

        "tenure_analysis":

            build_tenure_analysis(customers),

        "portfolio":

            build_portfolio(customers),

        "top_customers":

            customers[:10],

        "insights":

            build_insights(
                customers,
                summary
            ),

        "model": {

            "name": report["best_model"],

            "accuracy":

                report["test_results"]["accuracy"],

            "precision":

                report["test_results"]["precision"],

            "recall":

                report["test_results"]["recall"],

            "f1_score":

                report["test_results"]["f1_score"],

            "roc_auc":

                report["test_results"]["roc_auc"],

            "test_records":

                report["testing_records"]

        },

        "filters": {

            "contracts": sorted(

                historical["Contract"]
                .unique()
                .tolist()

            ),

            "internet_services": sorted(

                historical["InternetService"]
                .unique()
                .tolist()

            ),

            "maximum_tenure": int(

                historical["tenure"].max()

            )

        },

        "methodology": (

            "Historical metrics describe observed churn. "
            "Risk metrics use historically retained "
            "customers as a simulated active base. "
            "Model metrics are global held-out test results. "
            "Weighted exposure is not a calibrated "
            "future revenue loss forecast."

        )

    }
