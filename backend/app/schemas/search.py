"""
VisionCart — Schémas Pydantic v2 pour les réponses de recherche.
"""

from __future__ import annotations

from pydantic import BaseModel

from .products import PagedProductsOut, ProductOut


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
