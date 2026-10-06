import sys
import os

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import APIRouter, status
from schemas.analysis_schema import SonarQubeStatusResponse
from services.sonarqube_service import sonarqube_service

router = APIRouter(prefix="/sonarqube", tags=["SonarQube"])

@router.get(
    "/status",
    response_model=SonarQubeStatusResponse,
    status_code=status.HTTP_200_OK,
    summary="SonarQube Integration Status",
    description="Returns live diagnostic connectivity status for the local/remote SonarQube server and scanner."
)
async def get_sonarqube_status():
    return await sonarqube_service.get_status_summary()
