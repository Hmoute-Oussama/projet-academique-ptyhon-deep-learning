"""
VisionCart — Blueprint catalogue produits.
"""

from __future__ import annotations

import datetime

from flask import Blueprint, current_app, jsonify, request

from ..services.catalog_service import CatalogService
from .helpers import media_url, product_to_dict

bp = Blueprint("products", __name__)


@bp.get("/categories")
def list_categories():
    return jsonify(CatalogService.list_categories())


@bp.get("/brands")
def list_brands():
    return jsonify(CatalogService.list_brands())


@bp.get("/products")
def list_products():
    page = max(1, request.args.get("page", 1, type=int))
    per_page = max(1, min(60, request.args.get("per_page", 24, type=int)))
    q = request.args.get("q") or None
    categories = request.args.getlist("category") or None
    brands = request.args.getlist("brand") or None
    min_price = request.args.get("min_price", type=float)
    max_price = request.args.get("max_price", type=float)
    in_stock_raw = request.args.get("in_stock")
    in_stock = None
    if in_stock_raw is not None:
        in_stock = in_stock_raw.lower() in ("1", "true", "yes")
    sort = request.args.get("sort", "relevance")

    result = CatalogService.list_products(
        page=page,
        per_page=per_page,
        q=q,
        categories=categories,
        brands=brands,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        sort=sort,
    )

    items = [product_to_dict(p) for p in result["products"]]
    return jsonify({
        "items": items,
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


@bp.get("/products/suggestions")
def suggestions():
    limit = max(1, min(48, request.args.get("limit", 12, type=int)))
    exclude_category = request.args.get("exclude_category") or None

    products = CatalogService.get_suggestions(limit=limit, exclude_category=exclude_category)
    return jsonify({
        "items": [product_to_dict(p) for p in products],
        "generated_at": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
    })


@bp.get("/products/<slug>")
def get_product(slug: str):
    product = CatalogService.get_product_by_slug(slug)

    # Galerie : toutes les images sauf la principale
    primary = product.primary_image
    gallery = [
        media_url(img.path)
        for img in product.images
        if img != primary
    ]

    # Produits liés (même catégorie, différent)
    related: list[dict] = []
    if product.category:
        related_products = CatalogService.get_suggestions(
            limit=4, exclude_category=None
        )
        related = [
            product_to_dict(p)
            for p in related_products
            if p.id != product.id
        ][:4]

    data = product_to_dict(product)
    data["gallery"] = gallery
    data["related"] = related
    return jsonify(data)
