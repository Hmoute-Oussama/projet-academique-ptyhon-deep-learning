"""
VisionCart — Utilitaires JWT (auth admin).
"""

from __future__ import annotations

import datetime
import functools

import jwt
from flask import current_app, g, request

from ..errors import UnauthorizedError
from ..extensions import db
from ..models import AdminUser


def _secret() -> str:
    return current_app.config["JWT_SECRET_KEY"]


def generate_tokens(user: AdminUser) -> dict:
    now = datetime.datetime.utcnow()
    access_ttl = current_app.config.get("JWT_ACCESS_TTL", 3600)
    refresh_ttl = current_app.config.get("JWT_REFRESH_TTL", 604800)

    access_payload = {
        "sub": str(user.id),
        "email": user.email,
        "type": "access",
        "iat": now,
        "exp": now + datetime.timedelta(seconds=access_ttl),
    }
    refresh_payload = {
        "sub": str(user.id),
        "type": "refresh",
        "iat": now,
        "exp": now + datetime.timedelta(seconds=refresh_ttl),
    }
    return {
        "access_token": jwt.encode(access_payload, _secret(), algorithm="HS256"),
        "refresh_token": jwt.encode(refresh_payload, _secret(), algorithm="HS256"),
        "expires_in": access_ttl,
    }


def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, _secret(), algorithms=["HS256"])
        if payload.get("type") != "access":
            raise UnauthorizedError("Type de jeton invalide.")
        # Normalise sub en int
        payload["sub"] = int(payload["sub"])
        return payload
    except jwt.ExpiredSignatureError:
        raise UnauthorizedError("Le jeton d'accès a expiré.")
    except jwt.InvalidTokenError as exc:
        raise UnauthorizedError(f"Jeton invalide : {exc}")


def decode_refresh_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, _secret(), algorithms=["HS256"])
        if payload.get("type") != "refresh":
            raise UnauthorizedError("Type de jeton invalide.")
        payload["sub"] = int(payload["sub"])
        return payload
    except jwt.ExpiredSignatureError:
        raise UnauthorizedError("Le jeton de rafraîchissement a expiré.")
    except jwt.InvalidTokenError as exc:
        raise UnauthorizedError(f"Jeton invalide : {exc}")


def require_auth(f):
    """Décorateur — vérifie le jeton Bearer et charge l'admin dans g.current_user."""

    @functools.wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            raise UnauthorizedError("Jeton d'accès manquant.")
        token = auth_header[7:]
        payload = decode_access_token(token)
        from sqlalchemy import select

        user = db.session.execute(
            select(AdminUser).where(AdminUser.id == payload["sub"], AdminUser.is_active == True)  # noqa: E712
        ).scalar_one_or_none()
        if not user:
            raise UnauthorizedError("Utilisateur introuvable ou inactif.")
        g.current_user = user
        return f(*args, **kwargs)

    return decorated
