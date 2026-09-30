import os
from typing import List
from dotenv import load_dotenv

# Load environment variables from .env if present
load_dotenv()

class Settings:
    PROJECT_NAME: str = "AI-Assisted Code Review and Defect Prediction API"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"
    
    # Server network settings
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    
    # CORS Origins allowed for React frontend (development & production)
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "*"
    ]
    
    # Future integration placeholders (strictly unconfigured initially)
    SONARQUBE_URL: str = os.getenv("SONARQUBE_URL", "")
    SONARQUBE_TOKEN: str = os.getenv("SONARQUBE_TOKEN", "")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    
    # Operational flags
    SONARQUBE_ENABLED: bool = bool(SONARQUBE_URL and SONARQUBE_TOKEN)
    LLM_ENABLED: bool = False  # Set to True once live prompt pipeline and model binding is connected
    ML_MODEL_ENABLED: bool = False  # Set to True once trained scikit-learn / XGBoost model artifact is loaded
    XAI_ENABLED: bool = False       # Set to True once TreeSHAP model artifact is loaded

settings = Settings()
