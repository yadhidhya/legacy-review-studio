import asyncio
import sys
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

# Ensure backend directory is in python module search path
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from config import settings
from schemas.analysis_schema import HealthResponse
from routers import analysis, auth, sonarqube
from services.sonarqube_service import sonarqube_service
from services.static_analysis_service import readiness as static_analysis_readiness
from services.prediction_service import PredictionError, prediction_service
from services.xai_service import xai_service

app_start_time = time.time()

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        await prediction_service.warm_up()
    except PredictionError:
        # Live analyses report the model failure without blocking other services.
        pass
    yield


app = FastAPI(
    lifespan=lifespan,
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
app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(sonarqube.router, prefix=settings.API_PREFIX)


@app.middleware("http")
async def private_responses(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith(("/api/analyze", "/api/auth")):
        response.headers["Cache-Control"] = "no-store"
    response.headers.setdefault("Referrer-Policy", "same-origin")
    return response

@app.get(
    "/api/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    tags=["System"],
    summary="Health Check",
    description="Returns backend service operational health, version, uptime, and integration readiness."
)
async def health_check():
    sq_readiness = "disabled"
    if settings.SONARQUBE_ENABLED:
        # The dashboard uses this endpoint to decide if it can submit a review.
        # Keep a slow scanner status check within the client's 2.5-second timeout.
        try:
            sq_status = await asyncio.wait_for(sonarqube_service.get_status_summary(), timeout=1.5)
        except asyncio.TimeoutError:
            sq_readiness = "unknown (status check timed out)"
        except Exception:
            sq_readiness = "unknown (status check failed)"
        else:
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
            "static_analysis": static_analysis_readiness(),
            "llm_engine": "configured" if settings.LLM_ENABLED else "unconfigured",
            "ml_defect_classifier": prediction_service.status,
            "xai_shap_engine": xai_service.status
        }
    )

@app.get("/api", tags=["System"])
async def root():
    return {
        "message": "AI-Assisted Code Review and Defect Prediction API is running.",
        "health": "/api/health",
        "documentation": "/docs"
    }


frontend_dist = os.environ.get("FRONTEND_DIST")
if frontend_dist:
    workspace = Path(frontend_dist)

    @app.get("/workspace", include_in_schema=False)
    def open_workspace():
        # The retired offline worker only intercepted the root path.
        return FileResponse(workspace / "index.html", media_type="text/html", headers={"Cache-Control": "no-store"})

    @app.api_route("/downloads/Legacy-Review-Studio.apk", methods=["GET", "HEAD"], include_in_schema=False)
    def download_android_app():
        apk = workspace / "downloads" / "Legacy-Review-Studio.apk"
        if not apk.is_file():
            raise HTTPException(404, "Android download unavailable.")
        return FileResponse(
            apk,
            media_type="application/vnd.android.package-archive",
            filename=apk.name,
            headers={"Cache-Control": "no-cache"},
        )

    app.mount("/", StaticFiles(directory=workspace, html=True), name="workspace")
else:
    app.add_api_route("/", root, include_in_schema=False)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
