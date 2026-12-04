"""Studio settings.

Controls which tier the server runs in and where the hosted Claude proxy lives.
Local-first by default; the subscription seam is configured but not yet wired.
"""

from __future__ import annotations

from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="STUDIO_", env_file=".env")

    # Server
    host: str = "127.0.0.1"
    port: int = 8500

    # Browser origins allowed to call the API (the Vite dev server by default).
    # Can be set with the STUDIO_CORS_ORIGINS environment variable (a JSON list).
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # Tier: "local" uses a local LLM (Ollama); "subscription" routes LLM calls
    # to the hosted Claude proxy (see proxy_url). DB always stays local.
    tier: Literal["local", "subscription"] = "local"

    # Default local LLM (Ollama)
    ollama_base_url: str = "http://localhost:11434"
    local_llm_model: str = "llama3.2"

    # Hosted Claude proxy (subscription tier) — not active yet
    proxy_url: str = ""
    proxy_api_key: str = ""

    # Where Studio keeps its own project metadata + per-project engine output
    data_dir: str = "./studio_data"


settings = Settings()
