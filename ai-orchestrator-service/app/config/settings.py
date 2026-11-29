from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application Settings configured via environment variables and .env file.
    Follows 12-factor app configuration methodology.
    """
    PORT: int = 5001
    ENVIRONMENT: str = "development"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "openai/gpt-oss-20b"
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "openrouter/free"
    XAI_API_KEY: str = ""
    XAI_MODEL: str = "grok-4.3"
    AI_PROVIDER_ORDER: str = "gemini,groq,openrouter"
    AI_PROVIDER_TIMEOUT_SECONDS: float = 90.0
    AI_PROVIDER_COOLDOWN_SECONDS: int = 60
    OPENROUTER_SITE_URL: str = ""
    OPENROUTER_APP_NAME: str = "PathPilot AI"
    REDIS_URL: str = "redis://localhost:6379/0"
    CACHE_TTL_SECONDS: int = 604800  # 7 Days default TTL
    CORS_ORIGIN: str = "http://localhost:3000"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


@lru_cache()
def get_settings() -> Settings:
    """
    Singleton provider for application settings with LRU caching.
    Ensures environment variables are only parsed once during lifecycle.
    """
    return Settings()
