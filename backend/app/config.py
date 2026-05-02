import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/bidding"
    AI_BASE_URL: str = "https://open.bigmodel.cn/api/paas/v4"
    AI_API_KEY: str = ""
    AI_MODEL: str = "glm-4"
    UPLOAD_DIR: str = "./uploads"
    HIGH_THRESHOLD: int = 80
    SQL_ECHO: bool = False

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()
