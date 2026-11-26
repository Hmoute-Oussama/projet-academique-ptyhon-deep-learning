"""
VisionCart — Configuration multi-environnement.
Toutes les valeurs sont surchargeables par variables d'environnement.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

# Charge .env depuis la racine du projet (deux niveaux au-dessus de ce fichier)
_ROOT = Path(__file__).resolve().parent.parent.parent
load_dotenv(_ROOT / ".env", override=False)


def _env(key: str, default: Any = None) -> Any:
    return os.environ.get(key, default)


def _bool(key: str, default: bool = False) -> bool:
    val = os.environ.get(key, str(default)).lower()
    return val in ("1", "true", "yes", "on")


def _int(key: str, default: int) -> int:
    try:
        return int(os.environ.get(key, str(default)))
    except ValueError:
        return default


def _float(key: str, default: float) -> float:
    try:
        return float(os.environ.get(key, str(default)))
    except ValueError:
        return default


def _list(key: str, default: str = "") -> list[str]:
    raw = os.environ.get(key, default)
    return [v.strip() for v in raw.split(",") if v.strip()]


class BaseConfig:
    # Flask
    SECRET_KEY: str = _env("APP_SECRET_KEY", "dev-secret-change-in-production")
    DEBUG: bool = False
    TESTING: bool = False
    JSON_SORT_KEYS: bool = False

    # Base de données
    SQLALCHEMY_DATABASE_URI: str = _env(
        "DATABASE_URL", "sqlite:///./var/visioncart.db"
    )
    SQLALCHEMY_ENGINE_OPTIONS: dict = {
        "pool_pre_ping": True,
        "pool_size": _int("DB_POOL_SIZE", 5),
        "max_overflow": _int("DB_MAX_OVERFLOW", 10),
    }
    SQLALCHEMY_ECHO: bool = _bool("DB_ECHO", False)
    SQLALCHEMY_TRACK_MODIFICATIONS: bool = False

    # CORS
    CORS_ORIGINS: list[str] = _list(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    )

    # Upload / validation images
    UPLOAD_MAX_BYTES: int = _int("UPLOAD_MAX_BYTES", 5 * 1024 * 1024)
    UPLOAD_ALLOWED_MIMES: list[str] = _list(
        "UPLOAD_ALLOWED_MIMES", "image/jpeg,image/png,image/webp,image/bmp"
    )
    UPLOAD_MIN_DIMENSION: int = _int("UPLOAD_MIN_DIMENSION", 64)
    UPLOAD_MAX_DIMENSION: int = _int("UPLOAD_MAX_DIMENSION", 8000)
    MEDIA_ROOT: str = _env("MEDIA_ROOT", "./data/media")
    MEDIA_URL_PREFIX: str = _env("MEDIA_URL_PREFIX", "/media")
    MAX_CONTENT_LENGTH: int = _int("UPLOAD_MAX_BYTES", 5 * 1024 * 1024)

    # Moteur CBIR
    EXTRACTOR: str = _env("EXTRACTOR", "resnet50")
    EMBEDDING_NORM: str = _env("EMBEDDING_NORM", "l2")
    METRIC: str = _env("METRIC", "cosine")
    DEVICE: str = _env("DEVICE", "auto")
    TORCH_NUM_THREADS: int = _int("TORCH_NUM_THREADS", 4)
    MODEL_WEIGHTS_DIR: str = _env("MODEL_WEIGHTS_DIR", "./var/models")
    WARMUP_ON_START: bool = _bool("WARMUP_ON_START", True)

    # Index vectoriel
    INDEX_BACKEND: str = _env("INDEX_BACKEND", "faiss")
    INDEX_DIR: str = _env("INDEX_DIR", "./data/index")
    INDEX_AUTOLOAD: bool = _bool("INDEX_AUTOLOAD", True)

    # Recherche
    SEARCH_DEFAULT_TOP_K: int = _int("SEARCH_DEFAULT_TOP_K", 24)
    SEARCH_MAX_TOP_K: int = _int("SEARCH_MAX_TOP_K", 60)
    SEARCH_MIN_SCORE: float = _float("SEARCH_MIN_SCORE", 0.15)
    SEARCH_BLEND_ALPHA: float = _float("SEARCH_BLEND_ALPHA", 0.7)
    SEARCH_TEXT_WEIGHT: float = _float("SEARCH_TEXT_WEIGHT", 0.3)
    SEARCH_CANDIDATE_POOL: int = _int("SEARCH_CANDIDATE_POOL", 500)

    # JWT
    JWT_SECRET_KEY: str = _env("JWT_SECRET_KEY", "jwt-secret-change-in-production")
    JWT_ACCESS_TTL: int = _int("JWT_ACCESS_TTL", 3600)
    JWT_REFRESH_TTL: int = _int("JWT_REFRESH_TTL", 604800)

    # Admin par défaut
    ADMIN_EMAIL: str = _env("ADMIN_EMAIL", "admin@visioncart.local")
    ADMIN_PASSWORD: str = _env("ADMIN_PASSWORD", "Admin123!")

    # Rate limiting
    RATE_LIMIT_ENABLED: bool = _bool("RATE_LIMIT_ENABLED", True)
    RATELIMIT_DEFAULT: str = _env("RATE_LIMIT_DEFAULT", "200/minute")
    RATELIMIT_SEARCH: str = _env("RATE_LIMIT_SEARCH", "60/minute")
    RATELIMIT_STORAGE_URI: str = "memory://"
    RATELIMIT_HEADERS_ENABLED: bool = True

    # App info
    APP_NAME: str = _env("APP_NAME", "VisionCart")
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = _env("APP_ENV", "development")

    # Logging
    LOG_LEVEL: str = _env("APP_LOG_LEVEL", "INFO")
    LOG_JSON: bool = _bool("APP_LOG_JSON", False)


class DevelopmentConfig(BaseConfig):
    DEBUG: bool = True
    SQLALCHEMY_ECHO: bool = _bool("DB_ECHO", False)
    # SQLite n'a pas de pool — on vide les options de pool
    SQLALCHEMY_ENGINE_OPTIONS: dict = {"pool_pre_ping": True}


class TestingConfig(BaseConfig):
    TESTING: bool = True
    DEBUG: bool = True
    SQLALCHEMY_DATABASE_URI: str = "sqlite:///:memory:"
    SQLALCHEMY_ENGINE_OPTIONS: dict = {}
    WARMUP_ON_START: bool = False
    INDEX_AUTOLOAD: bool = False
    RATE_LIMIT_ENABLED: bool = False
    RATELIMIT_ENABLED: bool = False
    WTF_CSRF_ENABLED: bool = False


class ProductionConfig(BaseConfig):
    DEBUG: bool = False
    SQLALCHEMY_ECHO: bool = False
    LOG_JSON: bool = True


_configs: dict[str, type[BaseConfig]] = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}


def get_config(env: str | None = None) -> type[BaseConfig]:
    env = env or os.environ.get("APP_ENV", "development")
    return _configs.get(env, DevelopmentConfig)
