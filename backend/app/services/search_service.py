"""
VisionCart — Moteur de recherche hybride (image + texte).
"""

from __future__ import annotations

import re
import time
from typing import Any

import numpy as np
from sqlalchemy import or_, select
from sqlalchemy.orm import joinedload

from ..extensions import db
from ..errors import IndexUnavailableError, InvalidImageError
from ..models import Brand, Category, ImageEmbedding, Product, ProductImage, SearchLog
from .feature_extraction import BaseExtractor, get_extractor
from .vector_index import VectorIndex


class SearchService:
    """
    Singleton léger qui encapsule extracteur + index.
    Instancié une seule fois par process (warmup ou à la première requête).
    """

    _instance: "SearchService | None" = None

    def __init__(self, extractor: BaseExtractor, index: VectorIndex, config: dict) -> None:
        self.extractor = extractor
        self.index = index
        self.config = config

    # ------------------------------------------------------------------ #
    # Singleton                                                            #
    # ------------------------------------------------------------------ #

    @classmethod
    def get_instance(cls, config: dict) -> "SearchService":
        if cls._instance is not None:
            return cls._instance

        extractor = get_extractor(
            name=config.get("EXTRACTOR", "resnet50"),
            device=config.get("DEVICE", "cpu"),
            weights_dir=config.get("MODEL_WEIGHTS_DIR"),
        )
        index = VectorIndex(
            index_dir=config.get("INDEX_DIR", "./data/index"),
            backend=config.get("INDEX_BACKEND", "faiss"),
            dimension=extractor.embedding_dim,
        )
        if config.get("INDEX_AUTOLOAD", True):
            index.load()

        cls._instance = cls(extractor=extractor, index=index, config=config)
        return cls._instance

    @classmethod
    def reset_instance(cls) -> None:
        cls._instance = None

    # ------------------------------------------------------------------ #
    # Méta                                                                 #
    # ------------------------------------------------------------------ #

    def get_config_info(self) -> dict:
        return {
            "extractor": self.extractor.name,
            "embedding_dim": self.extractor.embedding_dim,
            "metric": self.config.get("METRIC", "cosine"),
            "index_backend": self.index.backend,
            "index_ready": self.index.is_ready,
            "indexed_products": self.index.size,
            "default_top_k": self.config.get("SEARCH_DEFAULT_TOP_K", 24),
            "max_top_k": self.config.get("SEARCH_MAX_TOP_K", 60),
            "min_score": self.config.get("SEARCH_MIN_SCORE", 0.15),
            "hybrid_enabled": True,
            "blend_alpha": self.config.get("SEARCH_BLEND_ALPHA", 0.7),
        }

    # ------------------------------------------------------------------ #
    # Recherche par image                                                  #
    # ------------------------------------------------------------------ #

    def search_by_image(
        self,
        file_data: bytes,
        query_text: str | None = None,
        top_k: int | None = None,
        category: str | None = None,
        min_score: float | None = None,
    ) -> dict:
        if not self.index.is_ready:
            raise IndexUnavailableError(
                "L'index vectoriel n'est pas disponible. "
                "Lancez la commande de ré-indexation."
            )

        t0 = time.perf_counter()
        top_k = min(
            top_k or self.config.get("SEARCH_DEFAULT_TOP_K", 24),
            self.config.get("SEARCH_MAX_TOP_K", 60),
        )
        min_score = min_score if min_score is not None else self.config.get("SEARCH_MIN_SCORE", 0.15)

        # 1. Extraction du vecteur requête
        from PIL import Image as PILImage
        import io

        try:
            pil_img = PILImage.open(io.BytesIO(file_data)).convert("RGB")
        except Exception as exc:
            raise InvalidImageError("Impossible d'ouvrir l'image pour l'extraction.") from exc

        query_vec = self.extractor.extract(pil_img)

        # 2. Recherche dans l'index (sur-échantillonnage pour filtrage)
        pool = self.config.get("SEARCH_CANDIDATE_POOL", 500)
        raw_results = self.index.search(query_vec, top_k=max(pool, top_k * 10))

        # 3. Chargement des produits associés
        image_ids = [r.image_id for r in raw_results]
        if not image_ids:
            took_ms = (time.perf_counter() - t0) * 1000
            self._log_search("image", query_text, top_k, took_ms, 0)
            return self._empty_response(query_text, top_k, category, min_score, took_ms)

        # Map image_id → score visuel
        visual_scores: dict[int, float] = {r.image_id: r.score for r in raw_results}

        # Chargement des images + produits
        images = db.session.execute(
            select(ProductImage)
            .options(
                joinedload(ProductImage.product).joinedload(Product.category),
                joinedload(ProductImage.product).joinedload(Product.brand),
                joinedload(ProductImage.product).joinedload(Product.images),
            )
            .where(ProductImage.id.in_(image_ids))
        ).unique().scalars().all()

        # 4. Filtrage catégorie
        def passes_filter(img: ProductImage) -> bool:
            p = img.product
            if not p or not p.is_active:
                return False
            if category and (not p.category or p.category.slug != category):
                return False
            return True

        filtered = [img for img in images if passes_filter(img)]

        # 5. Score hybride
        alpha = self.config.get("SEARCH_BLEND_ALPHA", 0.7)
        results = []
        for img in filtered:
            vis = visual_scores.get(img.id, 0.0)
            txt = 0.0
            matched_on = "visual"

            if query_text:
                txt = self._text_score(query_text, img.product)
                if txt > 0:
                    matched_on = "hybrid"
                score = alpha * vis + (1 - alpha) * txt
            else:
                score = vis

            if score < min_score:
                continue

            results.append({
                "image": img,
                "score": score,
                "visual_score": vis,
                "text_score": txt,
                "matched_on": matched_on,
            })

        results.sort(key=lambda x: x["score"], reverse=True)
        results = results[:top_k]

        took_ms = (time.perf_counter() - t0) * 1000
        self._log_search(
            "hybrid" if query_text else "image",
            query_text, top_k, took_ms, len(results),
        )

        return self._format_response(
            results=results,
            query_text=query_text,
            top_k=top_k,
            category=category,
            min_score=min_score,
            took_ms=took_ms,
            candidates=len(images),
            file_data=file_data,
        )

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _text_score(query: str, product: Product) -> float:
        """Score textuel simple basé sur la présence des mots dans les champs."""
        words = set(re.sub(r"[^\w\s]", " ", query.lower()).split())
        if not words:
            return 0.0
        text = " ".join(filter(None, [
            product.name,
            product.description,
            product.category.name if product.category else "",
            product.brand.name if product.brand else "",
        ])).lower()
        matches = sum(1 for w in words if w in text)
        return matches / len(words)

    def _empty_response(
        self, query_text, top_k, category, min_score, took_ms
    ) -> dict:
        return {
            "query": {
                "text": query_text,
                "top_k": top_k,
                "category": category,
                "min_score": min_score,
                "has_image": True,
                "image": None,
            },
            "engine": {
                "extractor": self.extractor.name,
                "embedding_dim": self.extractor.embedding_dim,
                "metric": self.config.get("METRIC", "cosine"),
                "index_backend": self.index.backend,
                "index_ready": self.index.is_ready,
            },
            "took_ms": round(took_ms, 1),
            "candidates": 0,
            "returned": 0,
            "results": [],
            "message": "Aucun article suffisamment proche n'a été trouvé dans le catalogue.",
        }

    def _format_response(
        self,
        results: list[dict],
        query_text: str | None,
        top_k: int,
        category: str | None,
        min_score: float,
        took_ms: float,
        candidates: int,
        file_data: bytes,
    ) -> dict:
        import hashlib
        from PIL import Image as PILImage
        import io

        # Infos image requête
        pil_img = PILImage.open(io.BytesIO(file_data))
        sha256 = hashlib.sha256(file_data).hexdigest()

        result_items = []
        for rank, r in enumerate(results, 1):
            img: ProductImage = r["image"]
            result_items.append({
                "rank": rank,
                "score": round(r["score"], 4),
                "visual_score": round(r["visual_score"], 4),
                "text_score": round(r["text_score"], 4),
                "similarity_percent": round(r["score"] * 100, 1),
                "matched_on": r["matched_on"],
                "product": img.product,
            })

        return {
            "query": {
                "text": query_text,
                "top_k": top_k,
                "category": category,
                "min_score": min_score,
                "has_image": True,
                "image": {
                    "filename": "upload",
                    "mime": "image/jpeg",
                    "width": pil_img.size[0],
                    "height": pil_img.size[1],
                    "sha256": sha256,
                },
            },
            "engine": {
                "extractor": self.extractor.name,
                "embedding_dim": self.extractor.embedding_dim,
                "metric": self.config.get("METRIC", "cosine"),
                "index_backend": self.index.backend,
                "index_ready": self.index.is_ready,
            },
            "took_ms": round(took_ms, 1),
            "candidates": candidates,
            "returned": len(result_items),
            "results": result_items,
            "message": (
                None
                if result_items
                else "Aucun article suffisamment proche n'a été trouvé dans le catalogue."
            ),
        }

    @staticmethod
    def _log_search(
        kind: str,
        query_text: str | None,
        top_k: int,
        took_ms: float,
        result_count: int,
    ) -> None:
        try:
            log = SearchLog(
                kind=kind,
                query_text=query_text,
                top_k=top_k,
                took_ms=round(took_ms, 1),
                result_count=result_count,
            )
            db.session.add(log)
            db.session.commit()
        except Exception:  # noqa: BLE001
            db.session.rollback()
