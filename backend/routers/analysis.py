import asyncio
import sys
import os
import logging
import math
import time
import uuid
import sqlite3
from fastapi import Query
from fastapi.responses import JSONResponse
from services.review_store import ReviewStore
from routers.auth import CurrentAccount
from datetime import datetime, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import APIRouter, HTTPException, status
from schemas.analysis_schema import AnalyzeRequest, AnalysisResponse, DefectPredictionResultSchema
from services.sonarqube_service import sonarqube_service
from services.static_analysis_service import scan_source
from services.boundary_service import check_java_discount_boundary
from services.llm_service import GeminiReviewError, gemini_access, llm_service
from services.prediction_service import PredictionError, prediction_service
from services.xai_service import xai_service
from config import settings

router = APIRouter(prefix="/analyze", tags=["Analysis"])
logger = logging.getLogger(__name__)

async def run_sonarqube(request: AnalyzeRequest):
    if not settings.SONARQUBE_ENABLED:
        return None, None
    try:
        result = await sonarqube_service.analyze(
            source_code=request.source_code,
            filename=request.filename,
            language=request.language,
            project_name=request.project_name
        )
        return result, None
    except Exception:
        logger.warning("SonarQube analysis failed.")
        return None, "SonarQube could not complete the scan. Check the scanner and server status."


async def run_gemini(request: AnalyzeRequest, availability: str):
    if availability != "configured":
        return None, None
    try:
        review = await llm_service.review_code(
            source_code=request.source_code,
            filename=request.filename,
            language=request.language
        )
        return review, None
    except GeminiReviewError as exc:
        return None, exc
    except Exception:
        # Unexpected exceptions can carry a provider request or response body.
        logger.warning("Gemini review failed unexpectedly")
        return None, GeminiReviewError("Gemini review failed unexpectedly. Please try again.")


async def run_prediction(request: AnalyzeRequest):
    if not settings.ML_MODEL_ENABLED:
        state, error = "not_configured", "Defect prediction is disabled on the backend."
    else:
        try:
            return await prediction_service.predict_defects(request.source_code, request.language)
        except PredictionError as exc:
            state, error = "failed", str(exc)
        except Exception:
            logger.warning("Defect prediction failed.")
            state, error = "failed", "The defect model could not score this source file."
    return DefectPredictionResultSchema(
        status=state, integrationStatus=state, datasetStatus="unavailable", language=request.language,
        decisionThreshold=None, errorMessage=error,
    )


@router.post(
    "", 
    response_model=AnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze Source Code",
    description="Accepts source code, filename and language, and coordinates static analysis, LLM review, defect prediction, and XAI explanations."
)
async def submit_review(request: AnalyzeRequest, user: CurrentAccount):
    try:
        limit = await asyncio.to_thread(
            ReviewStore().reserve_review, user["id"], settings.REVIEWS_PER_ACCOUNT_HOUR, settings.REVIEWS_TOTAL_HOUR
        )
        if limit:
            retry_at, scope = limit
            retry_seconds = max(1, math.ceil(retry_at - time.time()))
            minutes = max(1, (retry_seconds + 59) // 60)
            return JSONResponse(
                status_code=429,
                content={
                    "detail": f"Live review limit reached for this {scope}. Try again in about {minutes} min.",
                    "code": "hourly_review_limit",
                    "scope": scope,
                    "retry_at": datetime.fromtimestamp(retry_at, timezone.utc).isoformat(),
                },
                headers={"Retry-After": str(retry_seconds)},
            )
    except (sqlite3.Error, OSError):
        raise HTTPException(503, "Review storage is temporarily unavailable.") from None
    return await analyze_code(request, owner_id=user["id"], reviewer_email=user["email"])


async def analyze_code(request: AnalyzeRequest, owner_id=None, reviewer_email: str = ""):
    try:
        start_time = time.time()
        analysis_id = f"ANL-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex.upper()}"
        lines_count = len(request.source_code.splitlines())

        availability = gemini_access(reviewer_email)
        if availability == "configured" and (
            request.include_gemini is False or (settings.GEMINI_REVIEWERS and not request.include_gemini)
        ):
            availability = "skipped"

        sonar_output, llm_output, prediction_output, static_result = await asyncio.gather(
            run_sonarqube(request), run_gemini(request, availability), run_prediction(request),
            scan_source(request.language, request.source_code, request.filename),
        )
        sonar_result, sonar_err_msg = sonar_output
        llm_result, llm_failure = llm_output
        llm_error = str(llm_failure) if llm_failure else None
        boundary_findings = (
            check_java_discount_boundary(request.source_code)
            if request.language == "java" and static_result.status == "completed" else []
        )
        prediction_result = prediction_output
        if sonar_result is None or sonar_result.cyclomaticComplexity is None:
            prediction_result.unavailableFeatures.append("sonarCyclomaticComplexity")
        else:
            prediction_result.sonarCyclomaticComplexity = sonar_result.cyclomaticComplexity

        xai_result = await xai_service.explain(prediction_result)

        sq_status = "disabled"
        if settings.SONARQUBE_ENABLED:
            if sonar_result is not None:
                sq_status = "connected"
            elif sonar_err_msg is not None:
                sq_status = "error"
            else:
                sq_status = "offline"

        llm_status = availability
        if llm_result is not None:
            llm_status = "completed"
        elif llm_failure:
            llm_status = llm_failure.status

        services_status = {
            "api_server": "online",
            "code_ingestion": "ready",
            "sonarqube": sq_status,
            "static_analysis": static_result.status,
            "llm_review": llm_status,
            "defect_prediction": prediction_result.status or prediction_result.integrationStatus,
            "xai_explainer": xai_result.status
        }

        if sonar_result:
            summary_msg = f"SonarQube found {sonar_result.bugsCount} bugs, {sonar_result.vulnerabilitiesCount} vulnerabilities and {sonar_result.codeSmellsCount} code smells."
        elif sonar_err_msg:
            summary_msg = "Source code received. The SonarQube scan failed."
        else:
            summary_msg = "Source code received and validated."
        if static_result.status == "completed":
            summary_msg += f" {static_result.engine} returned {len(static_result.findings)} findings."
        else:
            summary_msg += f" {static_result.engine} scan {static_result.status}."
        if llm_result is not None:
            summary_msg += f" Gemini review completed with {len(llm_result.findings)} findings."
        elif llm_error:
            summary_msg += " The Gemini review failed."

        completed_at = datetime.now(timezone.utc)
        local_time = None
        if request.time_zone:
            try:
                local_time = completed_at.astimezone(ZoneInfo(request.time_zone))
            except (ZoneInfoNotFoundError, ValueError):
                # The canonical audit time is still valid if a client supplies an unknown zone.
                pass

        result = AnalysisResponse(
            project_name=request.project_name, saved=True,
            analysis_id=analysis_id,
            status="success",
            mode="live_api",
            timestamp=completed_at.strftime("%Y-%m-%d %H:%M:%S UTC"),
            local_timestamp=local_time.isoformat(timespec="seconds") if local_time else None,
            time_zone=request.time_zone if local_time else None,
            filename=request.filename,
            language=request.language,
            lines_of_code=lines_count,
            services_status=services_status,
            message=summary_msg,
            static_analysis=static_result,
            boundary_findings=boundary_findings,
            sonarqube=sonar_result,
            sonarqube_error=sonar_err_msg,
            llmReview=llm_result,
            llm_error=llm_error,
            defectPrediction=prediction_result,
            defect_prediction_error=prediction_result.errorMessage,
            explainability=xai_result
        )
        try:
            await asyncio.to_thread(ReviewStore().save, result, owner_id)
        except (sqlite3.Error, OSError):
            result.saved = False
            logger.warning("Review storage unavailable.")
        return result

    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(ve)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Analysis pipeline execution failed."
        )


@router.get("/history")
def list_reviews(user: CurrentAccount, limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
                 scored_only: bool = False):
    try:
        return ReviewStore().summaries(limit, offset, user["id"], scored_only=scored_only)
    except (sqlite3.Error, OSError):
        raise HTTPException(503, "Review history unavailable.") from None


@router.get("/history/{review_id}", response_model=AnalysisResponse)
def get_review(review_id: str, user: CurrentAccount):
    try:
        result = ReviewStore().get(review_id, user["id"])
    except (sqlite3.Error, OSError, ValueError):
        raise HTTPException(503, "Saved review unavailable.") from None
    if result is None:
        raise HTTPException(404, "Review not found.")
    return result
