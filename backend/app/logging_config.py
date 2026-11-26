"""
VisionCart — Configuration du logging structuré.
"""

from __future__ import annotations

import logging
import sys

from flask import Flask


def configure_logging(app: Flask) -> None:
    """Configure le logging pour l'application."""
    log_level = getattr(logging, app.config.get("LOG_LEVEL", "INFO").upper(), logging.INFO)
    use_json = app.config.get("LOG_JSON", False)

    if use_json:
        try:
            import json

            class JsonFormatter(logging.Formatter):
                def format(self, record: logging.LogRecord) -> str:
                    log_obj = {
                        "level": record.levelname,
                        "logger": record.name,
                        "message": record.getMessage(),
                        "time": self.formatTime(record),
                    }
                    if record.exc_info:
                        log_obj["exc_info"] = self.formatException(record.exc_info)
                    return json.dumps(log_obj, ensure_ascii=False)

            handler = logging.StreamHandler(sys.stdout)
            handler.setFormatter(JsonFormatter())
        except Exception:  # noqa: BLE001
            handler = logging.StreamHandler(sys.stdout)
    else:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(
            logging.Formatter(
                "%(asctime)s [%(levelname)s] %(name)s — %(message)s",
                datefmt="%Y-%m-%dT%H:%M:%S",
            )
        )

    # Logger racine de l'app
    app.logger.handlers.clear()
    app.logger.addHandler(handler)
    app.logger.setLevel(log_level)
    app.logger.propagate = False

    # Silencer werkzeug en production
    wz_logger = logging.getLogger("werkzeug")
    if not app.debug:
        wz_logger.setLevel(logging.WARNING)
