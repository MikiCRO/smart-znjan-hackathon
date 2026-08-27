from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-4-6"
    database_url: str = "sqlite:///./smart_znjan.db"
    # Dev frontends: 3007 is the default `npm run dev` port, the rest are
    # kept so an older checkout / second terminal still works.
    cors_origins: str = (
        "http://localhost:3007,http://127.0.0.1:3007,"
        "http://localhost:3001,http://127.0.0.1:3001,"
        "http://localhost:3000,http://127.0.0.1:3000"
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def has_api_key(self) -> bool:
        return bool(self.anthropic_api_key)


settings = Settings()
