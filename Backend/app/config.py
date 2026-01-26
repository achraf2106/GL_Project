# app/config.py
from pydantic_settings import BaseSettings
from pydantic import AnyHttpUrl, EmailStr

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str

    # JWT Settings
    SECRET_KEY: str
    ALGORITHM: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int

    # Email Verification
    VERIFICATION_TOKEN_SECRET: str
    VERIFICATION_TOKEN_EXPIRE_HOURS: int

    # SMTP Settings
    SMTP_HOST: str
    SMTP_PORT: int
    SMTP_USER: EmailStr
    SMTP_PASSWORD: str
    EMAIL_FROM: EmailStr

    # Frontend URL
    FRONTEND_URL: AnyHttpUrl

    # Cloudinary
    CLOUDINARY_CLOUD_NAME: str
    CLOUDINARY_API_KEY: str
    CLOUDINARY_API_SECRET: str

    # Pydantic v2 configuration
    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8"
    }

# Initialize settings
settings = Settings()
