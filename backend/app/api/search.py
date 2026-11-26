"""
VisionCart — Blueprint recherche image / texte.
"""

from __future__ import annotations

from flask import Blueprint, current_app, jsonify, request

from ..errors import ValidationError
from ..extensions import limiter
from ..models import SearchLog
from ..services.catalog_service import CatalogService
from ..services.search_service import SearchService
from .helpers import media_url, product_to_dict

bp = Blueprint("search", __name__)


def _get_svc() -> SearchService:
    return SearchService.get_instance(current_app.config)


@bp.get("/search/config")
def search_config():
    svc = _get_svc()
    return jsonify(svc.get_config_info())


@bp.post("/search/image")
@limiter.limit("60/minute")
def search_image():
    svc = _get_svc()

    if "image" not in request.files:
        raise ValidationError("Champ 'image' manquant dans le formulaire multipart.")

    file = request.files["image"]
    if not file or not file.filename:
        raise ValidationError("Aucun fichier image fourni.")

    file_data = file.read()
    query_text = request.form.get("q") or None
    top_k = request.form.get("top_k", type=int)
    category = request.form.get("category") or None
    min_score = request.form.get("min_score", type=float)

    # Validation image (délégée au service)
    result = svc.search_by_image(
        file_data=file_data,
        query_text=query_text,
        top_k=top_k,
        category=category,
        min_score=min_score,
    )

    # Sérialisation des produits dans les résultats
    serialized = []
    for item in result["results"]:
        serialized.append({
            "rank": item["rank"],
            "score": item["score"],
            "visual_score": item["visual_score"],
            "text_score": item["text_score"],
            "similarity_percent": item["similarity_percent"],
            "matched_on": item["matched_on"],
            "product": product_to_dict(item["product"]),
        })
    result["results"] = serialized

    return jsonify(result)


@bp.post("/search/text")
@limiter.limit("60/minute")
def search_text():
    data = request.get_json(silent=True) or {}
    q = data.get("q", "").strip()
    if not q:
        raise ValidationError("Le champ 'q' est requis et ne peut pas être vide.")

    page = max(1, int(data.get("page", 1)))
    per_page = max(1, min(60, int(data.get("per_page", 12))))
    category = data.get("category") or None

    result = CatalogService.list_products(
        page=page,
        per_page=per_page,
        q=q,
        categories=[category] if category else None,
    )

    # Log
    try:
        from ..extensions import db

        log = SearchLog(
            kind="text",
            query_text=q,
            top_k=per_page,
            took_ms=0.0,
            result_count=result["total"],
        )
        db.session.add(log)
        db.session.commit()
    except Exception:  # noqa: BLE001
        pass

    return jsonify({
        "query": {"q": q},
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


@bp.get("/search/history")
def search_history():
    limit = max(1, min(100, request.args.get("limit", 20, type=int)))
    from sqlalchemy import select

    from ..extensions import db

    logs = db.session.execute(
        select(SearchLog).order_by(SearchLog.created_at.desc()).limit(limit)
    ).scalars().all()

    return jsonify({
        "items": [
            {
                "id": log.id,
                "kind": log.kind,
                "query_text": log.query_text,
                "top_k": log.top_k,
                "took_ms": log.took_ms,
                "result_count": log.result_count,
                "created_at": log.created_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
            for log in logs
        ]
    })
