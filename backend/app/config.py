from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # OpenAI
    openai_api_key: str = ""
    openai_model: str = "gpt-4o"
    embedding_model: str = "text-embedding-3-large"

    # Database
    database_url: str = "postgresql://localhost:5432/investiq"

    # Redis
    redis_url: str = "redis://localhost:6379"

    # Market Data
    polygon_api_key: str = ""
    alpha_vantage_key: str = ""
    finnhub_api_key: str = ""

    # Auth
    secret_key: str = "change-this-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480

    # App
    environment: str = "development"
    debug: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()
