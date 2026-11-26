"""
VisionCart — Fonctions utilitaires pour les blueprints.
"""

from __future__ import annotations

from flask import current_app, request

from ..models import Product, ProductImage


def media_url(relative_path: str | None) -> str:
    """Construit une URL absolue pour un fichier média."""
    if not relative_path:
        return ""
    base = request.host_url.rstrip("/")
    prefix = current_app.config.get("MEDIA_URL_PREFIX", "/media")
    path = relative_path.lstrip("/")
    return f"{base}{prefix}/{path}"


def product_to_dict(product: Product) -> dict:
    """Convertit un produit SQLAlchemy en dict JSON (contrat API)."""
    primary = product.primary_image

    return {
        "id": product.id,
        "sku": product.sku,
        "slug": product.slug,
        "name": product.name,
        "description": product.description,
        "price": round(float(product.price), 2),
        "currency": product.currency,
        "stock": product.stock,
        "rating": product.rating,
        "category": {
            "id": product.category.id,
            "slug": product.category.slug,
            "name": product.category.name,
        } if product.category else None,
        "brand": {
            "id": product.brand.id,
            "slug": product.brand.slug,
            "name": product.brand.name,
        } if product.brand else None,
        "image_url": media_url(primary.path) if primary else "",
        "thumbnail_url": media_url(primary.thumbnail_path or primary.path) if primary else "",
        "created_at": product.created_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updated_at": product.updated_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
    }
