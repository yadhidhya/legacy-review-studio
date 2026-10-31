import sys
import os
import logging
import time
import uuid
from datetime import datetime

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import APIRouter, HTTPException, status
from schemas.analysis_schema import AnalyzeRequest, AnalysisResponse
from services.sonarqube_service import sonarqube_service
from services.llm_service import llm_service
from services.prediction_service import prediction_service
from services.xai_service import xai_service
from config import settings

router = APIRouter(prefix="/analyze", tags=["Analysis"])
logger = logging.getLogger(__name__)

@router.post(
    "", 
    response_model=AnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze Source Code",
    description="Accepts source code, filename and language, and coordinates static analysis, LLM review, defect prediction, and XAI explanations."
)
async def analyze_code(request: AnalyzeRequest):
    try:
        start_time = time.time()
        analysis_id = f"ANL-{datetime.utcnow().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
        lines_count = len(request.source_code.splitlines())

        # 1. SonarQube static analysis (only if live server is enabled)
        sonar_result = None
        sonar_err_msg = None
        if settings.SONARQUBE_ENABLED:
            try:
                sonar_result = await sonarqube_service.analyze(
                    source_code=request.source_code,
                    filename=request.filename,
                    language=request.language,
                    project_name=request.project_name
                )
            except Exception as sq_err:
                detail = str(sq_err).strip() or "No additional error details were provided."
                sonar_err_msg = f"{type(sq_err).__name__}: {detail}"
                logger.exception("SonarQube analysis failed for %s", request.filename)

        # 2. LLM semantic review (only if live API is enabled)
        llm_result = None
        if settings.LLM_ENABLED:
            llm_result = await llm_service.review_code(
                source_code=request.source_code,
                filename=request.filename,
                language=request.language
            )

        # 3. ML defect prediction (only if model artifact is loaded)
        prediction_result = None
        if settings.ML_MODEL_ENABLED:
            prediction_result = await prediction_service.predict_defects(
                source_code=request.source_code,
                filename=request.filename,
                language=request.language,
                cyclomatic_complexity=sonar_result.cyclomaticComplexity if sonar_result else 1
            )

        # 4. XAI explanation (only if TreeSHAP explainer is loaded)
        xai_result = None
        if settings.XAI_ENABLED and prediction_result:
            xai_result = await xai_service.explain(
                source_code=request.source_code,
                predicted_score=prediction_result.defectProbability,
                cyclomatic_complexity=sonar_result.cyclomaticComplexity if sonar_result else 1
            )

        sq_status = "disabled"
        if settings.SONARQUBE_ENABLED:
            if sonar_result is not None:
                sq_status = "connected"
            elif sonar_err_msg is not None:
                sq_status = "error"
            else:
                sq_status = "offline"

        services_status = {
            "api_server": "online",
            "code_ingestion": "ready",
            "sonarqube": sq_status,
            "llm_review": "connected" if settings.LLM_ENABLED else "in_development",
            "defect_prediction": "connected" if settings.ML_MODEL_ENABLED else "not_implemented",
            "xai_explainer": "connected" if settings.XAI_ENABLED else "not_implemented"
        }

        if sonar_result:
            summary_msg = f"Live SonarQube analysis completed ({sonar_result.bugsCount} bugs, {sonar_result.vulnerabilitiesCount} vulns, {sonar_result.codeSmellsCount} smells). Downstream modules (LLM, ML, XAI) remain in development."
        elif sonar_err_msg:
            summary_msg = f"Live source code ingested. SonarQube execution note: {sonar_err_msg}. Downstream modules in development."
        else:
            summary_msg = "Live source code successfully received and validated by FastAPI backend. Downstream analysis modules are in development."

        return AnalysisResponse(
            analysis_id=analysis_id,
            status="success",
            mode="live_api",
            timestamp=datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
            filename=request.filename,
            language=request.language,
            lines_of_code=lines_count,
            services_status=services_status,
            message=summary_msg,
            sonarqube=sonar_result,
            sonarqube_error=sonar_err_msg,
            llmReview=llm_result,
            defectPrediction=prediction_result,
            xai=xai_result
        )

    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(ve)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis pipeline execution failed: {str(e)}"
        )
