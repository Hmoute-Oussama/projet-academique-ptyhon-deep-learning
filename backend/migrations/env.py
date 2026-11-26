"""Alembic env.py — VisionCart."""

import os
import sys
from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

# Ajout du répertoire backend au path
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

# Config Alembic
config = context.config

# Logging — résout le chemin de alembic.ini correctement
if config.config_file_name is not None:
    ini_path = config.config_file_name
    if not os.path.isabs(ini_path) and not os.path.exists(ini_path):
        # Essaie depuis le répertoire backend
        alt = os.path.join(BACKEND_DIR, os.path.basename(ini_path))
        if os.path.exists(alt):
            ini_path = alt
    fileConfig(ini_path)

# Chargement des modèles
from app.extensions import db
from app import create_app
import app.models  # noqa: F401 — force le chargement de tous les modèles

target_metadata = db.metadata


def get_url() -> str:
    return os.environ.get("DATABASE_URL", "sqlite:///./var/visioncart.db")


def run_migrations_offline() -> None:
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    cfg = config.get_section(config.config_ini_section) or {}
    cfg["sqlalchemy.url"] = get_url()

    connectable = engine_from_config(
        cfg,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
