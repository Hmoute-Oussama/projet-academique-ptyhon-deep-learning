"""
VisionCart — Blueprint Administration (JWT requis).
"""

from __future__ import annotations

import datetime
import json
import time

from flask import Blueprint, current_app, g, jsonify, request
from sqlalchemy import select
from werkzeug.security import check_password_hash, generate_password_hash

from ..errors import NotFoundError, UnauthorizedError, ValidationError
from ..extensions import db
from ..models import AdminUser, ImageEmbedding, Product, ProductImage
from ..services.catalog_service import CatalogService
from ..services.image_service import ImageService
from .auth import decode_refresh_token, generate_tokens, require_auth
from .helpers import media_url, product_to_dict

bp = Blueprint("admin", __name__)


# ------------------------------------------------------------------ #
# Auth                                                                  #
# ------------------------------------------------------------------ #

@bp.post("/admin/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    user = db.session.execute(
        select(AdminUser).where(AdminUser.email == email, AdminUser.is_active == True)  # noqa: E712
    ).scalar_one_or_none()

    if not user or not check_password_hash(user.password_hash, password):
        raise UnauthorizedError("Email ou mot de passe incorrect.")

    # Mise à jour last_login_at
    user.last_login_at = datetime.datetime.utcnow()
    db.session.commit()

    tokens = generate_tokens(user)
    return jsonify({
        **tokens,
        "token_type": "Bearer",
        "user": {"id": user.id, "email": user.email, "full_name": user.full_name},
    })


@bp.post("/admin/auth/refresh")
def refresh_token():
    data = request.get_json(silent=True) or {}
    token = data.get("refresh_token", "")
    if not token:
        raise ValidationError("Le champ 'refresh_token' est requis.")

    payload = decode_refresh_token(token)
    user = db.session.execute(
        select(AdminUser).where(AdminUser.id == payload["sub"], AdminUser.is_active == True)  # noqa: E712
    ).scalar_one_or_none()
    if not user:
        raise UnauthorizedError("Utilisateur introuvable ou inactif.")

    access_ttl = current_app.config.get("JWT_ACCESS_TTL", 3600)
    tokens = generate_tokens(user)
    return jsonify({
        "access_token": tokens["access_token"],
        "expires_in": access_ttl,
    })


@bp.get("/admin/me")
@require_auth
def me():
    user: AdminUser = g.current_user
    return jsonify({
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "last_login_at": (
            user.last_login_at.strftime("%Y-%m-%dT%H:%M:%SZ")
            if user.last_login_at else None
        ),
    })


# ------------------------------------------------------------------ #
# Produits admin                                                        #
# ------------------------------------------------------------------ #

@bp.get("/admin/products")
@require_auth
def admin_list_products():
    page = max(1, request.args.get("page", 1, type=int))
    per_page = max(1, min(60, request.args.get("per_page", 24, type=int)))
    q = request.args.get("q") or None
    is_active_raw = request.args.get("is_active")
    is_active = None
    if is_active_raw is not None:
        is_active = is_active_raw.lower() in ("1", "true", "yes")

    result = CatalogService.list_products(
        page=page,
        per_page=per_page,
        q=q,
        include_inactive=True,
    )
    # Filtrage manuel is_active si demandé
    products = result["products"]
    if is_active is not None:
        products = [p for p in products if p.is_active == is_active]

    return jsonify({
        "items": [product_to_dict(p) for p in products],
        "pagination": {
            "page": result["page"],
            "per_page": result["per_page"],
            "total": result["total"],
            "pages": result["pages"],
            "has_next": result["has_next"],
            "has_prev": result["has_prev"],
        },
        "facets": result["facets"],
    })


@bp.post("/admin/products")
@require_auth
def admin_create_product():
    if "image" not in request.files:
        raise ValidationError("Le champ 'image' est requis pour la création d'un produit.")

    payload_raw = request.form.get("payload", "{}")
    try:
        payload = json.loads(payload_raw)
    except json.JSONDecodeError as exc:
        raise ValidationError(f"Le champ 'payload' n'est pas un JSON valide : {exc}") from exc

    required_fields = ["sku", "name", "price", "category_slug"]
    missing = [f for f in required_fields if f not in payload]
    if missing:
        raise ValidationError(f"Champs requis manquants : {', '.join(missing)}")

    file = request.files["image"]
    file_data = file.read()

    image_svc = ImageService(
        media_root=current_app.config.get("MEDIA_ROOT", "./data/media"),
        max_bytes=current_app.config.get("UPLOAD_MAX_BYTES", 5 * 1024 * 1024),
        allowed_mimes=current_app.config.get("UPLOAD_ALLOWED_MIMES"),
        min_dimension=current_app.config.get("UPLOAD_MIN_DIMENSION", 64),
        max_dimension=current_app.config.get("UPLOAD_MAX_DIMENSION", 8000),
    )
    info = image_svc.validate_and_store(file_data, file.filename or "upload")

    product = CatalogService.create_product(
        payload=payload,
        image_path=info.path,
        thumbnail_path=info.thumbnail_path,
        image_width=info.width,
        image_height=info.height,
        image_bytes=info.size_bytes,
        image_mime=info.mime,
        image_sha256=info.sha256,
    )

    # Calcul de l'embedding immédiatement
    _ingest_product(product)

    return jsonify(product_to_dict(product)), 201


@bp.put("/admin/products/<int:product_id>")
@require_auth
def admin_update_product(product_id: int):
    product = CatalogService.get_product_by_id(product_id)

    # Payload JSON ou form
    if request.content_type and "application/json" in request.content_type:
        payload = request.get_json(silent=True) or {}
    else:
        payload_raw = request.form.get("payload", "{}")
        try:
            payload = json.loads(payload_raw)
        except json.JSONDecodeError:
            payload = {}

    # Nouvelle image ?
    if "image" in request.files:
        file = request.files["image"]
        file_data = file.read()
        image_svc = ImageService(
            media_root=current_app.config.get("MEDIA_ROOT", "./data/media"),
            max_bytes=current_app.config.get("UPLOAD_MAX_BYTES", 5 * 1024 * 1024),
            allowed_mimes=current_app.config.get("UPLOAD_ALLOWED_MIMES"),
            min_dimension=current_app.config.get("UPLOAD_MIN_DIMENSION", 64),
            max_dimension=current_app.config.get("UPLOAD_MAX_DIMENSION", 8000),
        )
        info = image_svc.validate_and_store(file_data, file.filename or "upload")

        # Remplace l'image principale
        primary = product.primary_image
        if primary:
            primary.path = info.path
            primary.thumbnail_path = info.thumbnail_path
            primary.width = info.width
            primary.height = info.height
            primary.bytes = info.size_bytes
            primary.mime = info.mime
            primary.sha256 = info.sha256
            # Invalide l'embedding
            if primary.embedding:
                db.session.delete(primary.embedding)
        else:
            new_img = ProductImage(
                product_id=product.id,
                path=info.path,
                thumbnail_path=info.thumbnail_path,
                width=info.width,
                height=info.height,
                bytes=info.size_bytes,
                mime=info.mime,
                sha256=info.sha256,
                is_primary=True,
            )
            db.session.add(new_img)
        db.session.commit()
        db.session.refresh(product)
        _ingest_product(product)

    if payload:
        product = CatalogService.update_product(product_id, payload)

    return jsonify(product_to_dict(product))


@bp.delete("/admin/products/<int:product_id>")
@require_auth
def admin_delete_product(product_id: int):
    # Retrait de l'index avant suppression en base
    try:
        from ..services.search_service import SearchService

        svc = SearchService._instance
        if svc:
            product = CatalogService.get_product_by_id(product_id)
            for img in product.images:
                svc.index.remove(img.id)
    except Exception:  # noqa: BLE001
        pass

    CatalogService.delete_product(product_id)
    return "", 204


@bp.post("/admin/products/<int:product_id>/reindex")
@require_auth
def admin_reindex_product(product_id: int):
    t0 = time.perf_counter()
    product = CatalogService.get_product_by_id(product_id)
    _ingest_product(product)
    took_ms = round((time.perf_counter() - t0) * 1000, 1)
    return jsonify({
        "product_id": product_id,
        "reindexed": 1,
        "took_ms": took_ms,
    })


@bp.post("/admin/reindex")
@require_auth
def admin_reindex_all():
    data = request.get_json(silent=True) or {}
    scope = data.get("scope", "all")
    force = bool(data.get("force", False))

    from ..services.ingest_service import IngestService
    from ..services.search_service import SearchService

    svc = SearchService.get_instance(current_app.config)
    ingest = IngestService(
        extractor=svc.extractor,
        media_root=current_app.config.get("MEDIA_ROOT", "./data/media"),
    )
    result = ingest.reindex(scope=scope, force=force)

    # Reconstruction de l'index
    image_ids, matrix = ingest.build_index_from_db()
    if len(image_ids) > 0:
        svc.index.build(image_ids, matrix)
        svc.index.save()

    result["index_backend"] = svc.index.backend
    return jsonify(result)


# ------------------------------------------------------------------ #
# Stats                                                                 #
# ------------------------------------------------------------------ #

@bp.get("/admin/stats")
@require_auth
def admin_stats():
    from ..services.image_service import ImageService
    from ..services.search_service import SearchService

    counts = CatalogService.get_counts()

    index_info = {"backend": "numpy", "dimension": 0, "vectors": 0, "ready": False}
    try:
        svc = SearchService._instance
        if svc:
            index_info = {
                "backend": svc.index.backend,
                "dimension": svc.index.dimension,
                "vectors": svc.index.size,
                "ready": svc.index.is_ready,
            }
    except Exception:  # noqa: BLE001
        pass

    # Espace disque
    image_svc = ImageService(
        media_root=current_app.config.get("MEDIA_ROOT", "./data/media")
    )
    media_bytes = image_svc.get_total_media_bytes()

    return jsonify({
        **counts,
        "missing_embeddings": counts["images"] - counts["embeddings"],
        "index": index_info,
        "disk": {"media_bytes": media_bytes},
    })


# ------------------------------------------------------------------ #
# Helper ingest                                                         #
# ------------------------------------------------------------------ #

def _ingest_product(product: Product) -> None:
    """Calcule l'embedding et met à jour l'index en mémoire."""
    try:
        from ..services.ingest_service import IngestService
        from ..services.search_service import SearchService

        svc = SearchService.get_instance(current_app.config)
        ingest = IngestService(
            extractor=svc.extractor,
            media_root=current_app.config.get("MEDIA_ROOT", "./data/media"),
        )
        primary = product.primary_image
        if primary:
            db.session.refresh(primary)
            emb = ingest.ingest_image(primary)
            # Mise à jour de l'index en mémoire
            import numpy as np

            vec = np.frombuffer(emb.vector, dtype=np.float32).copy()
            # Suppression de l'ancienne entrée si elle existait
            svc.index.remove(primary.id)
            svc.index.add(primary.id, vec)
    except Exception as exc:  # noqa: BLE001
        current_app.logger.warning("Erreur lors de l'ingestion : %s", exc)
