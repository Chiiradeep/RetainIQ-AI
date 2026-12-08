
import csv
import io
import json
import re
import math

from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import StreamingResponse

from ml_api import load_report


router = APIRouter(
    prefix="/api/discovery",
    tags=["Data Discovery Studio"]
)

MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_ROWS = 10000
MAX_COLUMNS = 100

MISSING_VALUES = {
    "", "nan", "null", "none", "n/a"
}

FEATURE_ALIASES = {
    "gender": [
        "sex", "customer_gender"
    ],
    "SeniorCitizen": [
        "senior_citizen", "is_senior"
    ],
    "Partner": [
        "has_partner"
    ],
    "Dependents": [
        "has_dependents"
    ],
    "tenure": [
        "customer_tenure",
        "tenure_months",
        "months_subscribed",
        "subscription_months"
    ],
    "PhoneService": [
        "phone_service", "has_phone_service"
    ],
    "MultipleLines": [
        "multiple_lines", "multiple_phone_lines"
    ],
    "InternetService": [
        "internet_service",
        "internet_type",
        "internet_connection"
    ],
    "OnlineSecurity": [
        "online_security", "security_service"
    ],
    "OnlineBackup": [
        "online_backup", "backup_service"
    ],
    "DeviceProtection": [
        "device_protection"
    ],
    "TechSupport": [
        "tech_support", "technical_support"
    ],
    "StreamingTV": [
        "streaming_tv", "tv_streaming"
    ],
    "StreamingMovies": [
        "streaming_movies", "movie_streaming"
    ],
    "Contract": [
        "contract_type",
        "subscription_type",
        "subscription_contract"
    ],
    "PaperlessBilling": [
        "paperless_billing", "digital_billing"
    ],
    "PaymentMethod": [
        "payment_method",
        "payment_mode",
        "payment_type"
    ],
    "MonthlyCharges": [
        "monthly_charges",
        "monthly_charge",
        "monthly_bill",
        "monthly_fee"
    ],
    "TotalCharges": [
        "total_charges",
        "total_amount",
        "total_bill",
        "lifetime_charges"
    ]
}


def normalize_name(value):
    return re.sub(
        r"[^a-z0-9]",
        "",
        str(value).strip().lower()
    )


def is_missing(value):
    return str(value).strip().casefold() in MISSING_VALUES


def get_schema():
    return load_report()["schema"]


# =====================================
# CSV READING
# =====================================

async def read_csv_request(request):

    content = bytearray()

    async for chunk in request.stream():

        if len(content) + len(chunk) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="CSV exceeds the 5 MB file limit."
            )

        content.extend(chunk)

    if not content:
        raise HTTPException(
            status_code=422,
            detail="The uploaded CSV is empty."
        )

    try:
        decoded = content.decode("utf-8-sig")

    except UnicodeDecodeError:
        raise HTTPException(
            status_code=422,
            detail="Please use a UTF-8 encoded CSV."
        )

    if "\x00" in decoded:
        raise HTTPException(
            status_code=422,
            detail="Invalid CSV content."
        )

    try:
        reader = csv.reader(
            io.StringIO(decoded),
            strict=True
        )

        headers = next(reader, None)

        if not headers:
            raise HTTPException(
                status_code=422,
                detail="No CSV headers found."
            )

        columns = [
            header.strip()
            for header in headers
        ]

        if (
            len(columns) > MAX_COLUMNS
            or any(not column for column in columns)
            or len(columns) != len(set(columns))
        ):
            raise HTTPException(
                status_code=422,
                detail=(
                    "CSV must contain unique, nonempty "
                    "column names and at most 100 columns."
                )
            )

        rows = []

        for record_number, values in enumerate(
            reader, start=2
        ):

            if not values or not any(
                value.strip() for value in values
            ):
                continue

            if len(values) != len(columns):
                raise HTTPException(
                    status_code=422,
                    detail=(
                        f"CSV record {record_number} "
                        "has an incorrect column count."
                    )
                )

            rows.append({
                column: value.strip()
                for column, value in zip(columns, values)
            })

            if len(rows) > MAX_ROWS:
                raise HTTPException(
                    status_code=422,
                    detail="Maximum 10,000 records allowed."
                )

    except csv.Error:
        raise HTTPException(
            status_code=422,
            detail="Malformed CSV file."
        )

    if not rows:
        raise HTTPException(
            status_code=422,
            detail="No customer records found."
        )

    return columns, rows


# =====================================
# FEATURE MAPPING
# =====================================

def detect_mapping(columns, schema):

    mapping = {}
    used = set()

    for field in schema:

        feature = field["name"]

        aliases = {
            normalize_name(feature),
            *[
                normalize_name(alias)
                for alias in FEATURE_ALIASES.get(
                    feature, []
                )
            ]
        }

        exact = [
            column for column in columns
            if normalize_name(column)
            == normalize_name(feature)
            and column not in used
        ]

        alternative = [
            column for column in columns
            if normalize_name(column) in aliases
            and column not in used
        ]

        selected = None

        if len(exact) == 1:
            selected = exact[0]

        elif not exact and len(alternative) == 1:
            selected = alternative[0]

        mapping[feature] = selected

        if selected:
            used.add(selected)

    return mapping


def validate_mapping(mapping, columns, schema):

    if not isinstance(mapping, dict):
        raise HTTPException(
            status_code=422,
            detail="Mapping must be an object."
        )

    features = {
        field["name"] for field in schema
    }

    if set(mapping) - features:
        raise HTTPException(
            status_code=422,
            detail="Unknown model feature in mapping."
        )

    selected_mapping = {}
    used = set()

    for field in schema:

        feature = field["name"]
        column = mapping.get(feature)

        if column is not None:

            if (
                not isinstance(column, str)
                or column not in columns
            ):
                raise HTTPException(
                    status_code=422,
                    detail=f"Invalid mapping for {feature}."
                )

            if column in used:
                raise HTTPException(
                    status_code=422,
                    detail="A column cannot map to multiple features."
                )

            used.add(column)

        selected_mapping[feature] = column

    return selected_mapping


def resolve_mapping(mapping, columns, schema):

    if mapping is None:
        return detect_mapping(columns, schema)

    try:
        parsed = json.loads(mapping)

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=422,
            detail="Invalid feature mapping JSON."
        )

    return validate_mapping(
        parsed, columns, schema
    )


# =====================================
# FEATURE VALUE VALIDATION
# =====================================

def validate_feature_value(value, field):

    value = str(value).strip()

    if is_missing(value):
        return None, "missing"

    if field["type"] == "number":

        try:
            numeric = float(value)

        except (ValueError, TypeError, OverflowError):
            return None, "invalid"

        if not math.isfinite(numeric):
            return None, "invalid"

        minimum = field.get("min", 0)

        if numeric < minimum:
            return None, "invalid"

        # Conservative limits to avoid extreme
        # or numerically unsafe inputs.

        maximums = {
            "tenure": 72,
            "MonthlyCharges": 10000,
            "TotalCharges": 1000000
        }

        if numeric > maximums.get(
            field["name"], 1000000
        ):
            return None, "invalid"

        if field["name"] == "tenure":

            if not numeric.is_integer():
                return None, "invalid"

            numeric = int(numeric)

        return numeric, None

    options = {
        str(option).strip().casefold(): option
        for option in field.get("options", [])
    }

    if value.casefold() in options:
        return options[value.casefold()], None

    return None, "invalid"


# =====================================
# CONTROLLED DATA CLEANING
# =====================================

def apply_safe_cleaning(rows, mapping, enabled):

    cleaned = [
        dict(row) for row in rows
    ]

    repaired = 0

    if not enabled:
        return cleaned, repaired

    tenure_column = mapping.get("tenure")
    total_column = mapping.get("TotalCharges")

    if not tenure_column or not total_column:
        return cleaned, repaired

    for row in cleaned:

        try:
            zero_tenure = (
                float(row[tenure_column]) == 0
            )

        except (TypeError, ValueError):
            zero_tenure = False

        if zero_tenure and is_missing(
            row[total_column]
        ):
            row[total_column] = "0"
            repaired += 1

    return cleaned, repaired


# =====================================
# OPTIONAL COLUMN DETECTION
# =====================================

def detect_optional_columns(columns):

    target_candidates = [
        column for column in columns
        if normalize_name(column) in {
            "churn",
            "customerchurn",
            "churnstatus",
            "churnlabel"
        }
    ]

    id_candidates = [
        column for column in columns
        if normalize_name(column) in {
            "customerid",
            "customeridentifier",
            "clientid"
        }
    ]

    target = (
        target_candidates[0]
        if len(target_candidates) == 1
        else None
    )

    customer_id = (
        id_candidates[0]
        if len(id_candidates) == 1
        else None
    )

    return target, customer_id


# =====================================
# DATASET QUALITY REPORT
# =====================================

def analyze_dataset(
    columns,
    rows,
    mapping,
    schema,
    repaired=0
):

    details = []
    missing_features = []
    invalid_features = []
    valid_features = 0

    for field in schema:

        feature = field["name"]
        source = mapping.get(feature)

        missing_count = 0
        invalid_count = 0
        examples = []

        if source is None:

            missing_features.append(feature)
            status = "Missing feature"

        else:

            for index, row in enumerate(
                rows, start=1
            ):

                _, issue = validate_feature_value(
                    row[source], field
                )

                if issue == "missing":
                    missing_count += 1

                elif issue == "invalid":
                    invalid_count += 1

                if issue and len(examples) < 3:
                    examples.append({
                        "row": index,
                        "value": row[source][:80],
                        "issue": issue
                    })

            if missing_count or invalid_count:
                invalid_features.append(feature)
                status = "Review required"

            else:
                valid_features += 1
                status = "Valid"

        details.append({
            "feature": feature,
            "label": field.get("label", feature),
            "mapped_column": source,
            "status": status,
            "missing_values": missing_count,
            "invalid_values": invalid_count,
            "examples": examples,
            "expected_values": field.get(
                "options", []
            )
        })

    required = len(schema)

    matched = sum(
        value is not None
        for value in mapping.values()
    )

    duplicate_rows = len(rows) - len({
        tuple(row[column] for column in columns)
        for row in rows
    })

    missing_cells = sum(
        is_missing(value)
        for row in rows
        for value in row.values()
    )

    target, customer_id = detect_optional_columns(
        columns
    )

    target_valid = (
        target is not None
        and target not in mapping.values()
        and all(
            row[target].casefold()
            in {"yes", "no", "0", "1"}
            for row in rows
        )
    )

    duplicate_ids = 0
    missing_ids = 0

    if customer_id:

        ids = [
            row[customer_id]
            for row in rows
            if not is_missing(row[customer_id])
        ]

        duplicate_ids = len(ids) - len(set(ids))
        missing_ids = len(rows) - len(ids)

    reserved_mapping = [
        feature
        for feature, column in mapping.items()
        if column is not None
        and column in {target, customer_id}
    ]

    ready = (
        matched == required
        and valid_features == required
        and duplicate_rows == 0
        and duplicate_ids == 0
        and not reserved_mapping
    )

    status = (
        "Compatible"
        if ready
        else "Incompatible"
        if matched == 0
        else "Review required"
    )

    warnings = []

    if missing_features:
        warnings.append(
            "Supply or map every missing model feature."
        )

    if invalid_features:
        warnings.append(
            "Correct missing or invalid feature values."
        )

    if duplicate_rows or duplicate_ids:
        warnings.append(
            "Resolve duplicate records or customer IDs."
        )

    if reserved_mapping:
        warnings.append(
            "Customer IDs and churn labels must not "
            "be mapped to prediction features."
        )

    if missing_ids:
        warnings.append(
            "Missing customer IDs will receive row identifiers."
        )

    if repaired:
        warnings.append(
            f"{repaired} blank TotalCharges values "
            "were set to zero for zero-tenure customers."
        )

    if not target_valid:
        warnings.append(
            "Valid churn labels are unavailable. "
            "Observed churn metrics will not be calculated."
        )

    warnings.append(
        "Confirm telecom feature meaning, tenure in months "
        "and charges in USD. Schema compatibility does "
        "not establish predictive accuracy."
    )

    return {
        "status": status,
        "prediction_ready": ready,
        "required_features": required,
        "matched_features": matched,
        "valid_features": valid_features,
        "compatibility_score": round(
            matched / max(required, 1) * 100, 2
        ),
        "missing_features": missing_features,
        "invalid_features": invalid_features,
        "feature_details": details,
        "mapping": mapping,
        "extra_columns": [
            column for column in columns
            if column not in mapping.values()
        ],
        "warnings": warnings,
        "quality": {
            "total_rows": len(rows),
            "total_columns": len(columns),
            "missing_cells": missing_cells,
            "duplicate_rows": duplicate_rows,
            "duplicate_customer_ids": duplicate_ids,
            "missing_customer_ids": missing_ids,
            "repaired_values": repaired
        },
        "target": {
            "column": target,
            "available": target_valid
        },
        "customer_id_column": customer_id,
        "columns": columns,
        "preview": rows[:10]
    }


# =====================================
# SHARED PREPARATION PIPELINE
# =====================================

async def prepare_dataset(
    request,
    mapping=None,
    safe_clean=False
):

    columns, original_rows = await read_csv_request(
        request
    )

    schema = get_schema()

    selected_mapping = resolve_mapping(
        mapping, columns, schema
    )

    rows, repaired = apply_safe_cleaning(
        original_rows,
        selected_mapping,
        safe_clean
    )

    validation = analyze_dataset(
        columns,
        rows,
        selected_mapping,
        schema,
        repaired
    )

    return rows, schema, validation


# =====================================
# SCHEMA
# =====================================

@router.get("/schema")
def discovery_schema():

    report = load_report()

    return {
        "model": report["best_model"],
        "features": report["schema"],
        "maximum_file_size_mb": 5,
        "maximum_rows": MAX_ROWS,
        "maximum_columns": MAX_COLUMNS
    }


# =====================================
# SAMPLE DATASET
# =====================================

@router.get("/template")
def download_template():

    schema = get_schema()

    output = io.StringIO()

    writer = csv.DictWriter(
        output,
        fieldnames=[
            "customerID",
            *[
                field["name"]
                for field in schema
            ]
        ]
    )

    writer.writeheader()

    for index, tenure in enumerate(
        [6, 18, 48], start=1
    ):

        row = {
            field["name"]: field["default"]
            for field in schema
        }

        charge = 50 + index * 10

        row.update({
            "customerID": f"DEMO-{index:03d}",
            "tenure": tenure,
            "MonthlyCharges": charge,
            "TotalCharges": tenure * charge
        })

        writer.writerow(row)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition":
                'attachment; filename="RetainIQ_Sample_Customers.csv"'
        }
    )


# =====================================
# VALIDATION ENDPOINT
# =====================================

@router.post("/validate")
async def validate_dataset(
    request: Request,
    mapping: str | None = None,
    safe_clean: bool = False
):

    _, _, validation = await prepare_dataset(
        request,
        mapping,
        safe_clean
    )

    return {
        **validation,
        "model": load_report()["best_model"],
        "processing": {
            "stored_permanently": False,
            "original_dataset_modified": False
        }
    }
