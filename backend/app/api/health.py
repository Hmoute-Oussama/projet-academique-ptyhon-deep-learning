"""
VisionCart — Blueprint GET /health.
"""

from __future__ import annotations

import time

from flask import Blueprint, current_app, jsonify

from ..extensions import db

bp = Blueprint("health", __name__)


@bp.get("/health")
def health():
    start = current_app.config.get("START_TIME", time.time())
    uptime = round(time.time() - start, 1)

    checks: dict[str, str] = {}

    # Base de données
    try:
        db.session.execute(db.text("SELECT 1"))
        checks["database"] = "ok"
    except Exception:  # noqa: BLE001
        checks["database"] = "error"

    # Index vectoriel
    try:
        from ..services.search_service import SearchService

        svc = SearchService._instance
        if svc and svc.index.is_ready:
            checks["index"] = "ok"
        else:
            checks["index"] = "unavailable"
    except Exception:  # noqa: BLE001
        checks["index"] = "unavailable"

    # Extracteur
    try:
        from ..services.search_service import SearchService

        svc = SearchService._instance
        if svc and svc.extractor.is_ready():
            checks["extractor"] = "ok"
        else:
            checks["extractor"] = "not_loaded"
    except Exception:  # noqa: BLE001
        checks["extractor"] = "not_loaded"

    is_ok = all(v in ("ok",) for v in checks.values())
    status = "ok" if is_ok else "degraded"
    http_code = 200 if status == "ok" else 503

    return jsonify({
        "status": status,
        "version": current_app.config.get("APP_VERSION", "1.0.0"),
        "environment": current_app.config.get("APP_ENV", "development"),
        "uptime_s": uptime,
        "checks": checks,
    }), http_code
