
import os

from fastapi.middleware.cors import CORSMiddleware

from main import app

from ml_api import router as ml_router

from explain_api import router as explain_router

from risk_api import router as risk_router

from dashboard_api import router as dashboard_router

from retention_api import router as retention_router

from discovery_api import router as discovery_router

from discovery_predict_api import (
    router as discovery_predict_router
)

from discovery_retention_api import (
    router as discovery_retention_router
)


# =====================================
# APPLICATION CONFIGURATION
# =====================================

app.title = "RetainIQ AI"

app.version = "8.0.0"

app.description = (
    "Customer Retention Intelligence Platform "
    "with Machine Learning, SHAP Explainability, "
    "Revenue Intelligence and Custom Dataset Analytics."
)


# =====================================
# ENVIRONMENT-BASED CORS
# =====================================

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

production_origins = os.getenv(
    "FRONTEND_URL",
    ""
)

for origin in production_origins.split(","):

    origin = origin.strip().rstrip("/")

    if origin and origin not in allowed_origins:

        allowed_origins.append(origin)


# Remove the previous development-only
# CORS configuration before application startup.

app.user_middleware = [
    middleware
    for middleware in app.user_middleware
    if middleware.cls is not CORSMiddleware
]


app.add_middleware(

    CORSMiddleware,

    allow_origins=allowed_origins,

    allow_credentials=False,

    allow_methods=[
        "GET",
        "POST",
        "OPTIONS"
    ],

    allow_headers=[
        "Content-Type",
        "Accept",
        "Authorization"
    ]

)


# =====================================
# EXISTING PLATFORM ROUTERS
# =====================================

app.include_router(ml_router)

app.include_router(explain_router)

app.include_router(risk_router)

app.include_router(dashboard_router)

app.include_router(retention_router)


# =====================================
# DATA DISCOVERY STUDIO
# =====================================

app.include_router(discovery_router)

app.include_router(discovery_predict_router)

app.include_router(discovery_retention_router)


# =====================================
# DEPLOYMENT HEALTH CHECK
# =====================================

@app.get("/api/deployment/health")
def deployment_health():

    return {

        "status": "healthy",

        "application": "RetainIQ AI",

        "version": app.version,

        "workspaces": 7

    }
