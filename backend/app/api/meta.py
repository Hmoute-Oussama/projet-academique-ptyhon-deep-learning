"""
VisionCart — Blueprint GET /meta.
"""

from __future__ import annotations

from flask import Blueprint, current_app, jsonify
from sqlalchemy import func, select

from ..extensions import db
from ..models import Brand, Category, Product, ProductImage

bp = Blueprint("meta", __name__)


@bp.get("/meta")
def meta():
    cfg = current_app.config

    # Infos de l'index
    index_ready = False
    index_backend = cfg.get("INDEX_BACKEND", "numpy")
    extractor_name = cfg.get("EXTRACTOR", "resnet50")
    embedding_dim = 2048  # valeur par défaut ResNet50

    try:
        from ..services.search_service import SearchService

        svc = SearchService._instance
        if svc:
            index_ready = svc.index.is_ready
            index_backend = svc.index.backend
            extractor_name = svc.extractor.name
            embedding_dim = svc.extractor.embedding_dim
    except Exception:  # noqa: BLE001
        pass

    # Stats catalogue
    products_count = db.session.execute(
        select(func.count(Product.id)).where(Product.is_active == True)  # noqa: E712
    ).scalar_one()
    categories_count = db.session.execute(select(func.count(Category.id))).scalar_one()
    brands_count = db.session.execute(select(func.count(Brand.id))).scalar_one()
    images_count = db.session.execute(select(func.count(ProductImage.id))).scalar_one()

    return jsonify({
        "app_name": cfg.get("APP_NAME", "VisionCart"),
        "version": cfg.get("APP_VERSION", "1.0.0"),
        "engine": {
            "extractor": extractor_name,
            "embedding_dim": embedding_dim,
            "metric": cfg.get("METRIC", "cosine"),
            "index_backend": index_backend,
            "index_ready": index_ready,
        },
        "limits": {
            "max_upload_bytes": cfg.get("UPLOAD_MAX_BYTES", 5 * 1024 * 1024),
            "allowed_mimes": cfg.get("UPLOAD_ALLOWED_MIMES", []),
            "min_dimension": cfg.get("UPLOAD_MIN_DIMENSION", 64),
            "max_top_k": cfg.get("SEARCH_MAX_TOP_K", 60),
        },
        "catalog": {
            "products": products_count,
            "categories": categories_count,
            "brands": brands_count,
            "images": images_count,
        },
    })
