from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file="../.env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./parikhmaherskay.db"

    # JWT
    SECRET_KEY: str = "change-me-to-a-random-secret-key-at-least-32-chars"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ALGORITHM: str = "HS256"

    # Telegram Bot
    TELEGRAM_BOT_TOKEN: str = ""
    TELEGRAM_WEBHOOK_URL: str = ""

    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    # App
    APP_NAME: str = "Парикмахерская"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = True

    # Policy: minutes before appointment when cancellation is forbidden
    CANCELLATION_DEADLINE_MINUTES: int = 60

    # Default buffer between appointments (minutes)
    DEFAULT_BUFFER_MINUTES: int = 10

    # Reminder: minutes before appointment to send notification
    REMINDER_MINUTES_BEFORE: int = 60


settings = Settings()
