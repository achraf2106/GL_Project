# app/config.py
from pydantic_settings import BaseSettings
from pydantic import AnyHttpUrl, EmailStr
from pathlib import Path
import os

# Get the root directory (parent of Backend)
BASE_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = BASE_DIR / ".env"

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql://dzfituser:your_secure_password_here@localhost:5433/dzfit_db"

    # JWT Settings
    SECRET_KEY: str = "dev-secret-key-change-in-production-please-use-openssl-rand-hex-32"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Email Verification
    VERIFICATION_TOKEN_SECRET: str = "dev-verification-secret-change-in-production"
    VERIFICATION_TOKEN_EXPIRE_HOURS: int = 24

    # SMTP Settings (optional for development)
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: EmailStr = "your_email@gmail.com"
    SMTP_PASSWORD: str = "your_app_password_here"
    EMAIL_FROM: EmailStr = "your_email@gmail.com"

    # Frontend URL
    FRONTEND_URL: AnyHttpUrl = "http://localhost:3000"

    # Cloudinary (optional for development - can use placeholder)
    CLOUDINARY_CLOUD_NAME: str = "your_cloud_name"
    CLOUDINARY_API_KEY: str = "your_api_key"
    CLOUDINARY_API_SECRET: str = "your_api_secret"

    # Pydantic v2 configuration
    model_config = {
        "env_file": str(ENV_FILE) if ENV_FILE.exists() else ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
        "extra": "ignore",
    }

# Initialize settings
settings = Settings()
