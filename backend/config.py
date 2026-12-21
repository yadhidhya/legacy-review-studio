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
    ]
    REVIEWS_PER_ACCOUNT_HOUR: int = int(os.getenv("REVIEWS_PER_ACCOUNT_HOUR", "10"))
    REVIEWS_TOTAL_HOUR: int = int(os.getenv("REVIEWS_TOTAL_HOUR", "30"))
    
    # SonarQube configuration
    SONARQUBE_URL: str = os.getenv("SONARQUBE_URL", "http://localhost:9000").rstrip("/")
    SONARQUBE_TOKEN: str = os.getenv("SONARQUBE_TOKEN", "")
    SONARQUBE_PROJECT_KEY: str = os.getenv("SONARQUBE_PROJECT_KEY", "").strip()
    SONAR_SCANNER_BIN: str = os.getenv("SONAR_SCANNER_BIN", "sonar-scanner.bat" if os.name == "nt" else "sonar-scanner")
    SONARQUBE_TIMEOUT_SECONDS: int = int(os.getenv("SONARQUBE_TIMEOUT_SECONDS", "60"))
    
    # Only the FastAPI process reads the Gemini credentials.
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    GEMINI_REVIEWERS: frozenset[str] = frozenset(
        email.strip().casefold() for email in os.getenv("GEMINI_REVIEWERS", "").split(",") if email.strip()
    )
    
    # Operational flags
    SONARQUBE_ENABLED: bool = os.getenv("SONARQUBE_ENABLED", "true").lower() in ("true", "1", "yes")
    LLM_ENABLED: bool = GEMINI_API_KEY not in ("", "MY_GEMINI_API_KEY")
    ML_MODEL_ENABLED: bool = os.getenv("ML_MODEL_ENABLED", "true").lower() in ("true", "1", "yes")
    ML_DECISION_THRESHOLD: str = os.getenv("ML_DECISION_THRESHOLD", "").strip()
    XAI_ENABLED: bool = os.getenv("XAI_ENABLED", "true").lower() in ("true", "1", "yes")

settings = Settings()
