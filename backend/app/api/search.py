"""
VisionCart — Blueprint recherche image / texte.
"""

from __future__ import annotations

import math

from flask import Blueprint, current_app, jsonify, request

from ..errors import ValidationError
from ..extensions import limiter
from ..models import SearchLog
from ..schemas.search import TextSearchRequestIn
from ..services.catalog_service import CatalogService
from ..services.search_service import SearchService
from .helpers import product_to_dict, validate_input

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
    query_text = (request.form.get("q") or "").strip() or None
    category = (request.form.get("category") or "").strip() or None

    top_k = None
    top_k_raw = request.form.get("top_k")
    if top_k_raw:
        try:
            top_k = int(top_k_raw)
        except ValueError as exc:
            raise ValidationError("Le champ 'top_k' doit être un entier.") from exc
        if not 1 <= top_k <= svc.get_config_info()["max_top_k"]:
            raise ValidationError(
                f"Le champ 'top_k' doit être compris entre 1 et {svc.get_config_info()['max_top_k']}."
            )

    min_score = None
    min_score_raw = request.form.get("min_score")
    if min_score_raw:
        try:
            min_score = float(min_score_raw)
        except ValueError as exc:
            raise ValidationError("Le champ 'min_score' doit être un nombre.") from exc
        if not math.isfinite(min_score) or not 0 <= min_score <= 1:
            raise ValidationError("Le champ 'min_score' doit être compris entre 0 et 1.")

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
    data = validate_input(TextSearchRequestIn, request.get_json(silent=True))
    q = data.q.strip()
    if not q:
        raise ValidationError("Le champ 'q' est requis et ne peut pas être vide.")

    result = CatalogService.list_products(
        page=data.page,
        per_page=data.per_page,
        q=q,
        categories=[data.category] if data.category else None,
    )

    # Log
    try:
        from ..extensions import db

        log = SearchLog(
            kind="text",
            query_text=q,
            top_k=data.per_page,
            took_ms=0.0,
            result_count=result["total"],
        )
        db.session.add(log)
        db.session.commit()
    except Exception:
        db.session.rollback()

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
