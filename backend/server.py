from main import app
from ml_api import router as ml_router
from explain_api import router as explain_router
from risk_api import router as risk_router
from dashboard_api import router as dashboard_router
from retention_api import router as retention_router
from discovery_api import router as discovery_router
from discovery_predict_api import router as discovery_predict_router
from discovery_retention_api import router as discovery_retention_router

app.title = "RetainIQ AI"
app.version = "7.5.2"
for router in (ml_router, explain_router, risk_router, dashboard_router,
               retention_router, discovery_router, discovery_predict_router,
               discovery_retention_router):
    app.include_router(router)
