"""
VisionCart — Schémas Pydantic v2 pour l'administration.
"""

from __future__ import annotations

import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, field_serializer


class LoginRequestIn(BaseModel):
    email: str
    password: str


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str


class LoginResponseOut(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int
    user: AdminUserOut


class RefreshRequestIn(BaseModel):
    refresh_token: str


class RefreshResponseOut(BaseModel):
    access_token: str
    expires_in: int


class AdminMeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    last_login_at: datetime.datetime | None

    @field_serializer("last_login_at")
    def serialize_dt(self, dt: datetime.datetime | None) -> str | None:
        return dt.strftime("%Y-%m-%dT%H:%M:%SZ") if dt else None


class AdminProductPayloadIn(BaseModel):
    sku: str
    name: str
    description: str = ""
    price: float
    currency: str = "EUR"
    stock: int = 0
    rating: float | None = None
    category_slug: str
    brand_slug: str | None = None
    is_active: bool = True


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


class ReindexRequestIn(BaseModel):
    scope: str = "all"  # all | missing | stale
    force: bool = False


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
