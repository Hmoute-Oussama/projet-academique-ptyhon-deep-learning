"""
VisionCart — Schémas Pydantic v2 pour les produits.
"""

from __future__ import annotations

import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, field_serializer


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    description: str | None = None
    product_count: int = 0


class BrandOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    product_count: int = 0


class CategoryRefOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str


class BrandRefOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sku: str
    slug: str
    name: str
    description: str
    price: float
    currency: str
    stock: int
    rating: float | None
    is_active: bool
    category: CategoryRefOut | None
    brand: BrandRefOut | None
    image_url: str
    thumbnail_url: str
    created_at: datetime.datetime
    updated_at: datetime.datetime

    @field_serializer("created_at", "updated_at")
    def serialize_dt(self, dt: datetime.datetime) -> str:
        return dt.strftime("%Y-%m-%dT%H:%M:%SZ")

    @field_serializer("price")
    def serialize_price(self, v: Any) -> float:
        return round(float(v), 2)


class ProductDetailOut(ProductOut):
    gallery: list[str] = []
    related: list[ProductOut] = []


class PaginationOut(BaseModel):
    page: int
    per_page: int
    total: int
    pages: int
    has_next: bool
    has_prev: bool


class FacetBucketOut(BaseModel):
    slug: str
    name: str
    count: int


class FacetsOut(BaseModel):
    categories: list[FacetBucketOut] = []
    brands: list[FacetBucketOut] = []
    price: dict[str, float] = {"min": 0.0, "max": 0.0}


class PagedProductsOut(BaseModel):
    items: list[ProductOut]
    pagination: PaginationOut
    facets: FacetsOut


class SuggestionsOut(BaseModel):
    items: list[ProductOut]
    generated_at: str
