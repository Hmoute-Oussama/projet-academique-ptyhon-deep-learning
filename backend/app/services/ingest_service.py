"""
VisionCart — Service d'ingestion : calcul et persistance des embeddings.
"""

from __future__ import annotations

import time
from pathlib import Path

import numpy as np
from sqlalchemy import and_, select

from ..extensions import db
from ..models import ImageEmbedding, Product, ProductImage
from .feature_extraction import BaseExtractor


class IngestService:
    """Calcule les embeddings des images produits et les persiste."""

    def __init__(
        self,
        extractor: BaseExtractor,
        media_root: str,
    ) -> None:
        self.extractor = extractor
        self.media_root = Path(media_root)

    def ingest_image(self, image: ProductImage) -> ImageEmbedding:
        """Calcule l'embedding d'une image et le persiste (ou met à jour)."""
        from PIL import Image as PILImage

        img_path = self.media_root / image.path
        pil_img = PILImage.open(str(img_path)).convert("RGB")
        vec = self.extractor.extract(pil_img)

        existing = image.embedding
        if existing:
            existing.vector = vec.tobytes()
            existing.extractor = self.extractor.name
            existing.dimension = self.extractor.embedding_dim
            db.session.commit()
            return existing

        emb = ImageEmbedding(
            product_image_id=image.id,
            extractor=self.extractor.name,
            dimension=self.extractor.embedding_dim,
            metric="cosine",
            vector=vec.tobytes(),
        )
        db.session.add(emb)
        db.session.commit()
        return emb

    def ingest_product(self, product: Product) -> int:
        """Calcule l'embedding de l'image principale d'un produit. Retourne le nb traité."""
        primary = product.primary_image
        if not primary:
            return 0
        self.ingest_image(primary)
        return 1

    def reindex(
        self,
        scope: str = "all",
        force: bool = False,
    ) -> dict:
        """
        Ré-indexe les produits selon le scope :
          - 'all'     : tous les produits actifs
          - 'missing' : produits sans embedding
          - 'stale'   : embeddings avec un extracteur différent de l'actuel
        """
        t0 = time.perf_counter()

        from sqlalchemy.orm import joinedload

        query = select(Product).options(
            joinedload(Product.images).joinedload(ProductImage.embedding)
        ).where(Product.is_active == True)  # noqa: E712

        if scope == "missing":
            query = (
                query.outerjoin(
                    ProductImage,
                    and_(
                        ProductImage.product_id == Product.id,
                        ProductImage.is_primary.is_(True),
                    ),
                )
                .outerjoin(ImageEmbedding, ImageEmbedding.product_image_id == ProductImage.id)
                .where(ImageEmbedding.id.is_(None))
            )
        elif scope == "stale" and not force:
            query = query.join(Product.images).join(ProductImage.embedding).where(
                ImageEmbedding.extractor != self.extractor.name
            )

        products = db.session.execute(query).unique().scalars().all()

        processed = skipped = failed = 0
        for product in products:
            try:
                n = self.ingest_product(product)
                if n:
                    processed += 1
                else:
                    skipped += 1
            except Exception:
                db.session.rollback()
                failed += 1

        took_ms = (time.perf_counter() - t0) * 1000

        return {
            "processed": processed,
            "skipped": skipped,
            "failed": failed,
            "took_ms": round(took_ms, 1),
        }

    def build_index_from_db(self) -> tuple[list[int], np.ndarray]:
        """
        Charge tous les embeddings depuis la base et retourne
        (image_ids, matrix) pour construire l'index vectoriel.
        """
        rows = db.session.execute(
            select(ImageEmbedding)
            .join(ImageEmbedding.image)
            .join(ProductImage.product)
            .where(Product.is_active == True)  # noqa: E712
        ).scalars().all()

        if not rows:
            return [], np.empty((0, self.extractor.embedding_dim), dtype=np.float32)

        image_ids = []
        vectors = []
        for emb in rows:
            vec = np.frombuffer(emb.vector, dtype=np.float32).copy()
            if vec.shape[0] == self.extractor.embedding_dim:
                image_ids.append(emb.product_image_id)
                vectors.append(vec)

        if not vectors:
            return [], np.empty((0, self.extractor.embedding_dim), dtype=np.float32)

        return image_ids, np.vstack(vectors)
