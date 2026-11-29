"""
VisionCart — Exceptions métier et gestionnaires d'erreurs.
Toutes les erreurs lèvent une VisionCartError typée ; jamais de abort() brut.
"""

from __future__ import annotations

import re
import uuid
from typing import Any

from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException


class VisionCartError(Exception):
    """Erreur de base du domaine métier."""

    http_status: int = 500
    code: str = "INTERNAL_ERROR"

    def __init__(
        self,
        message: str = "Une erreur inattendue s'est produite.",
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.details = details or []


class ValidationError(VisionCartError):
    http_status = 400
    code = "VALIDATION_ERROR"


class InvalidImageError(VisionCartError):
    http_status = 400
    code = "INVALID_IMAGE"


class NotFoundError(VisionCartError):
    http_status = 404
    code = "NOT_FOUND"


class ConflictError(VisionCartError):
    http_status = 409
    code = "CONFLICT"


class PayloadTooLargeError(VisionCartError):
    http_status = 413
    code = "PAYLOAD_TOO_LARGE"


class UnsupportedMediaTypeError(VisionCartError):
    http_status = 415
    code = "UNSUPPORTED_MEDIA_TYPE"


class ImageTooSmallError(VisionCartError):
    http_status = 422
    code = "IMAGE_TOO_SMALL"


class ForbiddenError(VisionCartError):
    http_status = 403
    code = "FORBIDDEN"


class IndexUnavailableError(VisionCartError):
    http_status = 503
    code = "INDEX_UNAVAILABLE"


def _error_response(
    code: str,
    message: str,
    http_status: int,
    details: list[dict[str, Any]] | None = None,
):
    request_id = getattr(request, "request_id", str(uuid.uuid4()))
    body: dict[str, Any] = {
        "error": {
            "code": code,
            "message": message,
        },
        "request_id": request_id,
    }
    if details:
        body["error"]["details"] = details

    resp = jsonify(body)
    resp.status_code = http_status
    resp.headers["X-Request-ID"] = request_id
    return resp


def register_error_handlers(app: Flask) -> None:
    """Enregistre les gestionnaires d'erreurs sur l'application."""

    @app.before_request
    def _attach_request_id():
        supplied = request.headers.get("X-Request-ID", "")
        request.request_id = (
            supplied
            if re.fullmatch(r"[A-Za-z0-9._:-]{1,64}", supplied)
            else str(uuid.uuid4())
        )

    @app.after_request
    def _add_request_id_header(response):
        request_id = getattr(request, "request_id", "")
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    @app.errorhandler(VisionCartError)
    def handle_visioncart_error(exc: VisionCartError):
        return _error_response(
            code=exc.code,
            message=exc.message,
            http_status=exc.http_status,
            details=exc.details or None,
        )

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc: HTTPException):
        code_map = {
            400: "VALIDATION_ERROR",
            401: "UNAUTHORIZED",
            403: "FORBIDDEN",
            404: "NOT_FOUND",
            405: "METHOD_NOT_ALLOWED",
            409: "CONFLICT",
            413: "PAYLOAD_TOO_LARGE",
            415: "UNSUPPORTED_MEDIA_TYPE",
            429: "RATE_LIMITED",
        }
        code = code_map.get(exc.code or 500, "INTERNAL_ERROR")
        return _error_response(
            code=code,
            message=exc.description or str(exc),
            http_status=exc.code or 500,
        )

    @app.errorhandler(Exception)
    def handle_unhandled_exception(exc: Exception):
        app.logger.exception("Unhandled exception: %s", exc)
        # En production, on masque le détail
        message = (
            str(exc) if app.debug else "Une erreur interne inattendue s'est produite."
        )
        return _error_response(
            code="INTERNAL_ERROR",
            message=message,
            http_status=500,
        )
