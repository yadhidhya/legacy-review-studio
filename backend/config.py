import os
from typing import List

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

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
    
    # SonarQube configuration
    SONARQUBE_URL: str = os.getenv("SONARQUBE_URL", "http://localhost:9000").rstrip("/")
    SONARQUBE_TOKEN: str = os.getenv("SONARQUBE_TOKEN", "")
    SONARQUBE_PROJECT_KEY: str = os.getenv("SONARQUBE_PROJECT_KEY", "").strip()
    SONAR_SCANNER_BIN: str = os.getenv("SONAR_SCANNER_BIN", "sonar-scanner.bat" if os.name == "nt" else "sonar-scanner")
    SONARQUBE_TIMEOUT_SECONDS: int = int(os.getenv("SONARQUBE_TIMEOUT_SECONDS", "60"))
    
    # Future integration placeholders (strictly unconfigured initially)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    
    # Operational flags
    SONARQUBE_ENABLED: bool = os.getenv("SONARQUBE_ENABLED", "true").lower() in ("true", "1", "yes")
    LLM_ENABLED: bool = False  # Set to True once live prompt pipeline and model binding is connected
    ML_MODEL_ENABLED: bool = False  # Set to True once trained scikit-learn / XGBoost model artifact is loaded
    XAI_ENABLED: bool = False       # Set to True once TreeSHAP model artifact is loaded

settings = Settings()
