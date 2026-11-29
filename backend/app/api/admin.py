"""
VisionCart — Blueprint Administration.
"""

from __future__ import annotations

import json
import time

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import select

from ..errors import IndexUnavailableError, ValidationError
from ..extensions import db
from ..models import Product, ProductImage
from ..schemas.admin import AdminProductPayloadIn, ReindexRequestIn
from ..services.catalog_service import CatalogService
from ..services.image_service import ImageService
from .helpers import product_to_dict, validate_input

bp = Blueprint("admin", __name__)


# ------------------------------------------------------------------ #
# Produits admin                                                        #
# ------------------------------------------------------------------ #

@bp.get("/admin/products")
def admin_list_products():
    page = max(1, request.args.get("page", 1, type=int))
    per_page = max(1, min(60, request.args.get("per_page", 24, type=int)))
    q = request.args.get("q") or None
    is_active_raw = request.args.get("is_active")
    is_active = None
    if is_active_raw is not None:
        normalized = is_active_raw.lower()
        if normalized not in ("1", "true", "yes", "0", "false", "no"):
            raise ValidationError("Le filtre 'is_active' doit être un booléen.")
        is_active = normalized in ("1", "true", "yes")

    result = CatalogService.list_products(
        page=page,
        per_page=per_page,
        q=q,
        include_inactive=True,
        is_active=is_active,
    )

    return jsonify({
        "items": [product_to_dict(p) for p in result["products"]],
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


@bp.get("/admin/products/<int:product_id>")
def admin_get_product(product_id: int):
    product = CatalogService.get_product_by_id(product_id)
    return jsonify(product_to_dict(product))


@bp.post("/admin/products")
def admin_create_product():
    if "image" not in request.files:
        raise ValidationError("Le champ 'image' est requis pour la création d'un produit.")

    payload_raw = request.form.get("payload")
    try:
        payload_data = json.loads(payload_raw) if payload_raw is not None else None
    except json.JSONDecodeError as exc:
        raise ValidationError("Le champ 'payload' n'est pas un JSON valide.") from exc
    payload_in = validate_input(AdminProductPayloadIn, payload_data)
    payload = payload_in.model_dump()

    file = request.files["image"]
    file_data = file.read()
    image_svc = _image_service()
    info = image_svc.validate_and_store(file_data, file.filename or "upload")

    try:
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
    except Exception:
        db.session.rollback()
        _delete_media(image_svc, info.path, info.thumbnail_path)
        raise

    indexing_error = _sync_product_index(product, reingest=True)
    response = product_to_dict(product)
    if indexing_error:
        response["indexing_error"] = indexing_error
    return jsonify(response), 201


@bp.put("/admin/products/<int:product_id>")
def admin_update_product(product_id: int):
    product = CatalogService.get_product_by_id(product_id)
    was_active = product.is_active

    if request.content_type and "application/json" in request.content_type:
        payload_raw = request.get_json(silent=True)
    else:
        raw_form_payload = request.form.get("payload")
        try:
            payload_raw = json.loads(raw_form_payload) if raw_form_payload is not None else None
        except json.JSONDecodeError as exc:
            raise ValidationError("Le champ 'payload' n'est pas un JSON valide.") from exc

    payload_in = validate_input(AdminProductPayloadIn, payload_raw)
    payload = payload_in.model_dump()

    image_svc = _image_service()
    info = None
    old_media: list[str | None] = []
    try:
        if "image" in request.files:
            file = request.files["image"]
            info = image_svc.validate_and_store(file.read(), file.filename or "upload")
            product = CatalogService.update_product(product_id, payload, commit=False)

            primary = product.primary_image
            if primary:
                old_media = [primary.path, primary.thumbnail_path]
                primary.path = info.path
                primary.thumbnail_path = info.thumbnail_path
                primary.width = info.width
                primary.height = info.height
                primary.bytes = info.size_bytes
                primary.mime = info.mime
                primary.sha256 = _available_image_hash(info.sha256, exclude_image_id=primary.id)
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
                    sha256=_available_image_hash(info.sha256),
                    is_primary=True,
                )
                db.session.add(new_img)
        else:
            product = CatalogService.update_product(product_id, payload)

        if info is not None:
            db.session.commit()
            db.session.refresh(product)
    except Exception:
        db.session.rollback()
        if info is not None:
            _delete_media(image_svc, info.path, info.thumbnail_path)
        raise

    indexing_error = None
    if info is not None or was_active != product.is_active:
        indexing_error = _sync_product_index(product, reingest=info is not None)

    if old_media:
        _delete_media(image_svc, *old_media)

    response = product_to_dict(product)
    if indexing_error:
        response["indexing_error"] = indexing_error
    return jsonify(response)


@bp.delete("/admin/products/<int:product_id>")
def admin_delete_product(product_id: int):
    product = CatalogService.get_product_by_id(product_id)
    media_paths = [
        path
        for image in product.images
        for path in (image.path, image.thumbnail_path)
        if path
    ]

    from ..services.search_service import SearchService

    svc = SearchService._instance
    if svc:
        for image in product.images:
            svc.index.remove(image.id)
        svc.index.save()

    CatalogService.delete_product(product_id)
    _delete_media(_image_service(), *media_paths)
    return "", 204


@bp.post("/admin/products/<int:product_id>/reindex")
def admin_reindex_product(product_id: int):
    t0 = time.perf_counter()
    product = CatalogService.get_product_by_id(product_id)
    indexing_error = _sync_product_index(product, reingest=True)
    if indexing_error:
        raise IndexUnavailableError(indexing_error)
    took_ms = round((time.perf_counter() - t0) * 1000, 1)
    return jsonify({
        "product_id": product_id,
        "reindexed": 1 if product.primary_image else 0,
        "took_ms": took_ms,
    })


@bp.post("/admin/reindex")
def admin_reindex_all():
    data = validate_input(ReindexRequestIn, request.get_json(silent=True))

    from ..services.ingest_service import IngestService
    from ..services.search_service import SearchService

    svc = SearchService.get_instance(current_app.config)
    ingest = IngestService(
        extractor=svc.extractor,
        media_root=current_app.config.get("MEDIA_ROOT", "./data/media"),
    )
    result = ingest.reindex(scope=data.scope, force=data.force)

    # Reconstruction de l'index, y compris lorsqu'il devient vide.
    image_ids, matrix = ingest.build_index_from_db()
    svc.index.build(image_ids, matrix)
    svc.index.save()

    result["index_backend"] = svc.index.backend
    return jsonify(result)


# ------------------------------------------------------------------ #
# Stats                                                                 #
# ------------------------------------------------------------------ #

@bp.get("/admin/stats")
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
    except Exception:
        pass

    # Espace disque
    image_svc = ImageService(
        media_root=current_app.config.get("MEDIA_ROOT", "./data/media")
    )
    media_bytes = image_svc.get_total_media_bytes()

    return jsonify({
        **counts,
        "missing_embeddings": counts["missing_embeddings"],
        "index": index_info,
        "disk": {"media_bytes": media_bytes},
    })


# ------------------------------------------------------------------ #
# Helper ingest                                                         #
# ------------------------------------------------------------------ #

def _image_service() -> ImageService:
    return ImageService(
        media_root=current_app.config.get("MEDIA_ROOT", "./data/media"),
        max_bytes=current_app.config.get("UPLOAD_MAX_BYTES", 5 * 1024 * 1024),
        allowed_mimes=current_app.config.get("UPLOAD_ALLOWED_MIMES"),
        min_dimension=current_app.config.get("UPLOAD_MIN_DIMENSION", 64),
        max_dimension=current_app.config.get("UPLOAD_MAX_DIMENSION", 8000),
    )


def _delete_media(image_service: ImageService, *paths: str | None) -> None:
    for path in {path for path in paths if path}:
        image_service.delete(path)


def _available_image_hash(sha256: str, exclude_image_id: int | None = None) -> str | None:
    query = select(ProductImage.id).where(ProductImage.sha256 == sha256)
    if exclude_image_id is not None:
        query = query.where(ProductImage.id != exclude_image_id)
    return None if db.session.execute(query.limit(1)).first() else sha256


def _sync_product_index(product: Product, reingest: bool = False) -> str | None:
    try:
        import numpy as np

        from ..services.ingest_service import IngestService
        from ..services.search_service import SearchService

        svc = SearchService._instance
        if not product.is_active:
            if svc:
                for image in product.images:
                    svc.index.remove(image.id)
                svc.index.save()
            return None

        svc = SearchService.get_instance(current_app.config)
        ingest = IngestService(
            extractor=svc.extractor,
            media_root=current_app.config.get("MEDIA_ROOT", "./data/media"),
        )
        primary = product.primary_image
        if not primary:
            return None

        if reingest or primary.embedding is None:
            embedding = ingest.ingest_image(primary)
        else:
            embedding = primary.embedding

        if not svc.index.is_ready:
            image_ids, matrix = ingest.build_index_from_db()
            svc.index.build(image_ids, matrix)
        else:
            vector = np.frombuffer(embedding.vector, dtype=np.float32).copy()
            svc.index.remove(primary.id)
            svc.index.add(primary.id, vector)
        svc.index.save()
        return None
    except Exception as exc:
        current_app.logger.warning("Erreur lors de la synchronisation de l'index : %s", exc)
        return "Le produit est enregistré, mais l'index de recherche n'a pas pu être mis à jour."
