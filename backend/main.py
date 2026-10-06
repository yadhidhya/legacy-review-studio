import sys
import os
import time

# Ensure backend directory is in python module search path
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from schemas.analysis_schema import HealthResponse
from routers import analysis, sonarqube
from services.sonarqube_service import sonarqube_service

app_start_time = time.time()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="FastAPI Backend for Automated Code Review, SonarQube static metrics, ML defect prediction, and XAI explanations.",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Enable CORS for the React development server (default port 3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routers
app.include_router(analysis.router, prefix=settings.API_PREFIX)
app.include_router(sonarqube.router, prefix=settings.API_PREFIX)

@app.get(
    "/api/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    tags=["System"],
    summary="Health Check",
    description="Returns backend service operational health, version, uptime, and integration readiness."
)
async def health_check():
    sq_status = await sonarqube_service.get_status_summary()
    if sq_status.is_online and sq_status.scanner_detected:
        sq_readiness = f"online (v{sq_status.server_version or 'detected'})"
    elif sq_status.is_online:
        sq_readiness = "server_online (scanner_missing)"
    else:
        sq_readiness = f"offline ({settings.SONARQUBE_URL} unreachable)"

    return HealthResponse(
        status="ok",
        service=settings.PROJECT_NAME,
        version=settings.VERSION,
        uptime_seconds=round(time.time() - app_start_time, 2),
        services_readiness={
            "api_server": "online",
            "code_validation": "ready",
            "sonarqube_scanner": sq_readiness,
            "llm_engine": "in_development (API key binding pending)",
            "ml_defect_classifier": "not_implemented (trained model artifact pending)",
            "xai_shap_engine": "not_implemented (TreeSHAP binding pending)"
        }
    )

@app.get("/", tags=["System"])
async def root():
    return {
        "message": "AI-Assisted Code Review and Defect Prediction API is running.",
        "health": "/api/health",
        "documentation": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
