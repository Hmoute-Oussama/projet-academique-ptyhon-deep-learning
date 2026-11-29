"""
VisionCart — Schémas Pydantic v2 pour les réponses de recherche.
"""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

from .products import PagedProductsOut, ProductOut


class TextSearchRequestIn(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    q: str = Field(min_length=1, max_length=200)
    page: int = Field(default=1, ge=1)
    per_page: int = Field(default=12, ge=1, le=60)
    category: str | None = Field(default=None, max_length=80)


class EngineInfoOut(BaseModel):
    extractor: str
    embedding_dim: int
    metric: str
    index_backend: str
    index_ready: bool


class SearchQueryImageOut(BaseModel):
    filename: str
    mime: str
    width: int
    height: int
    sha256: str


class SearchQueryInfoOut(BaseModel):
    text: str | None
    top_k: int
    category: str | None
    min_score: float
    has_image: bool
    image: SearchQueryImageOut | None


class SearchResultItemOut(BaseModel):
    rank: int
    score: float
    visual_score: float
    text_score: float
    similarity_percent: float
    matched_on: str
    product: ProductOut


class SearchResponseOut(BaseModel):
    query: SearchQueryInfoOut
    engine: EngineInfoOut
    took_ms: float
    candidates: int
    returned: int
    results: list[SearchResultItemOut]
    message: str | None


class TextSearchResponseOut(PagedProductsOut):
    query: dict[str, str]
