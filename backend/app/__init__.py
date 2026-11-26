"""
VisionCart — Application factory Flask.
"""

from __future__ import annotations

import time

from flask import Flask

from .config import get_config
from .extensions import cors, db, limiter, migrate
from .logging_config import configure_logging


def create_app(env: str | None = None) -> Flask:
    """Crée et configure l'application Flask."""
    app = Flask(__name__, static_folder=None)

    # --- Configuration ---
    cfg = get_config(env)
    app.config.from_object(cfg)

    # Heure de démarrage (pour uptime)
    app.config["START_TIME"] = time.time()

    # --- Logging ---
    configure_logging(app)

    # --- Extensions ---
    db.init_app(app)
    migrate.init_app(app, db)
    cors.init_app(
        app,
        origins=app.config.get("CORS_ORIGINS", []),
        supports_credentials=True,
    )
    limiter.init_app(app)

    # --- Blueprints ---
    _register_blueprints(app)

    # --- Gestionnaires d'erreurs ---
    from .errors import register_error_handlers

    register_error_handlers(app)

    # --- Commandes CLI ---
    from .cli import register_cli

    register_cli(app)

    # --- Chargement de l'index au démarrage ---
    with app.app_context():
        _warmup(app)

    return app


def _register_blueprints(app: Flask) -> None:
    from .api.health import bp as health_bp
    from .api.meta import bp as meta_bp
    from .api.products import bp as products_bp
    from .api.search import bp as search_bp
    from .api.admin import bp as admin_bp
    from .api.metrics import bp as metrics_bp

    prefix = "/api/v1"
    app.register_blueprint(health_bp, url_prefix=prefix)
    app.register_blueprint(meta_bp, url_prefix=prefix)
    app.register_blueprint(products_bp, url_prefix=prefix)
    app.register_blueprint(search_bp, url_prefix=prefix)
    app.register_blueprint(admin_bp, url_prefix=prefix)
    app.register_blueprint(metrics_bp, url_prefix=prefix)

    # Fichiers média servis statiquement
    import os
    from flask import send_from_directory

    media_root = app.config.get("MEDIA_ROOT", "./data/media")

    @app.route("/media/<path:filename>")
    def serve_media(filename: str):
        return send_from_directory(os.path.abspath(media_root), filename)


def _warmup(app: Flask) -> None:
    """Préchargement optionnel du modèle et de l'index au démarrage."""
    if not app.config.get("WARMUP_ON_START", False):
        return
    try:
        from .services.search_service import SearchService

        SearchService.get_instance(app.config)
        app.logger.info("Warmup terminé — index et extracteur prêts.")
    except Exception as exc:  # noqa: BLE001
        app.logger.warning("Warmup ignoré : %s", exc)
