
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import pandas as pd


app = FastAPI(
    title="RetainIQ AI",
    description="Customer Retention Intelligence API",
    version="2.0.0"
)


# CORS Configuration

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Dataset location

DATA_PATH = (
    Path(__file__).resolve().parent
    / "data"
    / "telco_churn.csv"
)


# Load and clean dataset

def load_dataset():

    if not DATA_PATH.exists():

        raise HTTPException(
            status_code=404,
            detail="Customer dataset not found"
        )

    raw = pd.read_csv(DATA_PATH)

    required_columns = [
        "customerID",
        "gender",
        "SeniorCitizen",
        "tenure",
        "Contract",
        "InternetService",
        "PaymentMethod",
        "MonthlyCharges",
        "TotalCharges",
        "Churn"
    ]

    missing_columns = [
        col for col in required_columns
        if col not in raw.columns
    ]

    if missing_columns:

        raise HTTPException(
            status_code=400,
            detail=f"Missing columns: {missing_columns}"
        )

    df = raw.copy()

    # Convert numerical columns

    for col in [
        "TotalCharges",
        "MonthlyCharges",
        "tenure"
    ]:

        df[col] = pd.to_numeric(
            df[col],
            errors="coerce"
        )

    # Dataset quality before cleaning

    quality = {
        "total_rows": int(len(df)),
        "total_columns": int(len(df.columns)),
        "missing_values": int(df.isna().sum().sum()),
        "duplicate_rows": int(df.duplicated().sum()),
        "missing_total_charges": int(
            df["TotalCharges"].isna().sum()
        )
    }

    # Remove identical duplicate records

    df = df.drop_duplicates().copy()

    # Customers with zero tenure may have
    # no accumulated charges

    zero_tenure = (
        (df["tenure"] == 0)
        & df["TotalCharges"].isna()
    )

    df.loc[zero_tenure, "TotalCharges"] = 0

    # Keep missing TotalCharges for other
    # customers instead of inventing values

    # Remove records with missing essential fields

    essential = [
        col for col in required_columns
        if col != "TotalCharges"
    ]

    df = df.dropna(subset=essential).copy()

    df = df[
        df["Churn"].isin(["Yes", "No"])
    ].copy()

    # Create customer-friendly labels

    df["SeniorGroup"] = df["SeniorCitizen"].map({
        0: "Non-senior",
        1: "Senior citizen"
    }).fillna("Unknown")

    quality["cleaned_rows"] = int(len(df))

    quality["removed_rows"] = int(
        len(raw) - len(df)
    )

    quality["remaining_missing_values"] = int(
        df.isna().sum().sum()
    )

    return df, quality


# Safe numerical average

def safe_mean(series):

    if series.empty:
        return 0.0

    value = series.mean()

    if pd.isna(value):
        return 0.0

    return round(float(value), 2)


# Calculate overview metrics

def calculate_overview(df):

    total = len(df)

    churned = int(
        (df["Churn"] == "Yes").sum()
    )

    retained = int(
        (df["Churn"] == "No").sum()
    )

    churn_rate = (
        churned / total * 100
        if total else 0
    )

    retention_rate = (
        retained / total * 100
        if total else 0
    )

    return {
        "total_customers": int(total),
        "churned_customers": churned,
        "retained_customers": retained,
        "churn_rate": round(churn_rate, 2),
        "retention_rate": round(retention_rate, 2),
        "average_monthly_charge": safe_mean(
            df["MonthlyCharges"]
        ),
        "average_tenure": safe_mean(
            df["tenure"]
        )
    }


# Group-wise churn analysis

def grouped_analysis(df, column):

    results = []

    for name, group in df.groupby(
        column,
        observed=True
    ):

        total = len(group)

        churned = int(
            (group["Churn"] == "Yes").sum()
        )

        retained = total - churned

        rate = (
            churned / total * 100
            if total else 0
        )

        results.append({
            "name": str(name),
            "total": int(total),
            "churned": churned,
            "retained": int(retained),
            "churn_rate": round(rate, 2)
        })

    return results


# Tenure analysis

def tenure_analysis(df):

    temp = df.copy()

    temp["TenureGroup"] = pd.cut(
        temp["tenure"],
        bins=[-1, 12, 24, 36, 48, 60, float("inf")],
        labels=[
            "0-12",
            "13-24",
            "25-36",
            "37-48",
            "49-60",
            "61+"
        ]
    )

    return grouped_analysis(
        temp,
        "TenureGroup"
    )


# Monthly charge comparison

def monthly_charge_analysis(df):

    result = []

    for status, label in [
        ("No", "Retained"),
        ("Yes", "Churned")
    ]:

        group = df[
            df["Churn"] == status
        ]

        result.append({
            "name": label,
            "customers": int(len(group)),
            "average_charge": safe_mean(
                group["MonthlyCharges"]
            ),
            "average_tenure": safe_mean(
                group["tenure"]
            )
        })

    return result


# Generate rule-based business insights

def generate_insights(df):

    if df.empty:

        return [{
            "title": "No matching customers",
            "description": (
                "Change the filters to explore "
                "another customer segment."
            )
        }]

    insights = []

    # Contract insight

    contracts = grouped_analysis(
        df,
        "Contract"
    )

    eligible_contracts = [
        group for group in contracts
        if group["total"] >= 20
    ]

    if eligible_contracts:

        highest = max(
            eligible_contracts,
            key=lambda x: x["churn_rate"]
        )

        insights.append({
            "title": "Contract-based churn",

            "description": (
                f"{highest['name']} customers show "
                f"an observed churn rate of "
                f"{highest['churn_rate']:.2f}% "
                f"among eligible contract groups. "
                f"Investigate retention opportunities "
                f"in this segment."
            )
        })

    # Internet service insight

    services = grouped_analysis(
        df,
        "InternetService"
    )

    eligible_services = [
        group for group in services
        if group["total"] >= 20
    ]

    if eligible_services:

        highest_service = max(
            eligible_services,
            key=lambda x: x["churn_rate"]
        )

        insights.append({
            "title": "Service-level churn",

            "description": (
                f"The {highest_service['name']} "
                f"segment has an observed churn "
                f"rate of "
                f"{highest_service['churn_rate']:.2f}%. "
                f"Review service quality and "
                f"customer satisfaction."
            )
        })

    # Monthly charge insight

    churned = df[
        df["Churn"] == "Yes"
    ]

    retained = df[
        df["Churn"] == "No"
    ]

    if not churned.empty and not retained.empty:

        churn_charge = safe_mean(
            churned["MonthlyCharges"]
        )

        retained_charge = safe_mean(
            retained["MonthlyCharges"]
        )

        insights.append({
            "title": "Monthly charge comparison",

            "description": (
                f"Churned customers have an average "
                f"monthly charge of ${churn_charge:.2f}, "
                f"compared with ${retained_charge:.2f} "
                f"for retained customers. "
                f"Explore pricing and perceived value."
            )
        })

        insights.append({
            "title": "Customer loyalty patterns",

            "description": (
                f"Churned customers have an average "
                f"tenure of "
                f"{safe_mean(churned['tenure']):.2f} "
                f"months, while retained customers "
                f"average "
                f"{safe_mean(retained['tenure']):.2f} "
                f"months."
            )
        })

    if not insights:

        insights.append({
            "title": "Limited segment data",
            "description": (
                "There are not enough comparable "
                "customer groups for reliable "
                "segment-level observations."
            )
        })

    return insights


# Homepage endpoint

@app.get("/")
def home():

    return {
        "project": "RetainIQ AI",
        "message": "Backend is running successfully",
        "version": "2.0.0",
        "status": "online"
    }


# Backend health check

@app.get("/api/health")
def health():

    return {
        "status": "healthy",
        "service": "RetainIQ AI Backend"
    }


# Existing overview endpoint

@app.get("/api/overview")
def overview():

    df, _ = load_dataset()

    return calculate_overview(df)


# Filter options

@app.get("/api/filters")
def filters():

    df, _ = load_dataset()

    return {
        "contracts": sorted(
            df["Contract"].unique().tolist()
        ),

        "genders": sorted(
            df["gender"].unique().tolist()
        ),

        "internet_services": sorted(
            df["InternetService"].unique().tolist()
        ),

        "payment_methods": sorted(
            df["PaymentMethod"].unique().tolist()
        )
    }


# Main exploratory data analysis API

@app.get("/api/analytics")
def analytics(
    contract: str = "All",
    gender: str = "All",
    internet: str = "All",
    payment: str = "All"
):

    df, quality = load_dataset()

    filtered = df.copy()

    filter_map = {
        "Contract": contract,
        "gender": gender,
        "InternetService": internet,
        "PaymentMethod": payment
    }

    for column, value in filter_map.items():

        if value != "All":

            filtered = filtered[
                filtered[column] == value
            ]

    return {

        "overview": calculate_overview(
            filtered
        ),

        "contract_analysis": grouped_analysis(
            filtered,
            "Contract"
        ),

        "gender_analysis": grouped_analysis(
            filtered,
            "gender"
        ),

        "internet_analysis": grouped_analysis(
            filtered,
            "InternetService"
        ),

        "payment_analysis": grouped_analysis(
            filtered,
            "PaymentMethod"
        ),

        "senior_analysis": grouped_analysis(
            filtered,
            "SeniorGroup"
        ),

        "tenure_analysis": tenure_analysis(
            filtered
        ),

        "monthly_charge_analysis":
            monthly_charge_analysis(filtered),

        "insights": generate_insights(
            filtered
        ),

        "quality": quality
    }


# Dataset quality endpoint

@app.get("/api/data-quality")
def data_quality():

    _, quality = load_dataset()

    return quality
