"""
VisionCart — Schémas Pydantic v2 pour l'administration.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class StrictInput(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class AdminProductPayloadIn(StrictInput):
    sku: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=255)
    description: str = Field(default="", max_length=20_000)
    price: float = Field(gt=0, allow_inf_nan=False)
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    stock: int = Field(default=0, ge=0)
    rating: float | None = Field(default=None, ge=0, le=5, allow_inf_nan=False)
    category_slug: str = Field(min_length=1, max_length=80)
    brand_slug: str | None = Field(default=None, max_length=80)
    is_active: bool = True

    @field_validator("sku", "name", "category_slug")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("brand_slug")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        return value.strip() if value else None


class ReindexRequestIn(StrictInput):
    scope: Literal["all", "missing", "stale"] = "all"
    force: bool = False


class AdminIndexInfoOut(BaseModel):
    backend: str
    dimension: int
    vectors: int
    ready: bool


class AdminStatsOut(BaseModel):
    products: int
    active_products: int
    categories: int
    brands: int
    images: int
    embeddings: int
    missing_embeddings: int
    index: AdminIndexInfoOut
    disk: dict[str, int]


class ReindexResponseOut(BaseModel):
    processed: int
    skipped: int
    failed: int
    took_ms: float
    index_backend: str


class ProductReindexResponseOut(BaseModel):
    product_id: int
    reindexed: int
    took_ms: float
