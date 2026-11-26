"""
VisionCart — Index vectoriel FAISS avec repli NumPy.
"""

from __future__ import annotations

import os
import pickle
from pathlib import Path
from typing import NamedTuple

import numpy as np


class SearchResult(NamedTuple):
    image_id: int    # product_image_id
    score: float     # similarité cosinus ∈ [0, 1]


class VectorIndex:
    """
    Index vectoriel pour la recherche CBIR.
    Utilise FAISS IndexFlatIP si disponible, replie sur NumPy sinon.
    Les vecteurs doivent être normalisés L2 (produit scalaire == cosinus).
    """

    _INDEX_FILE = "vectors.index"
    _META_FILE = "vectors.meta"

    def __init__(
        self,
        index_dir: str,
        backend: str = "faiss",
        dimension: int | None = None,
    ) -> None:
        self.index_dir = Path(index_dir)
        self.index_dir.mkdir(parents=True, exist_ok=True)
        self._requested_backend = backend
        self._dimension = dimension

        # Données en mémoire
        self._image_ids: list[int] = []
        self._matrix: np.ndarray | None = None   # shape (N, D) float32
        self._faiss_index = None
        self._backend_used: str = "numpy"
        self._ready: bool = False

    # ------------------------------------------------------------------ #
    # Construction                                                         #
    # ------------------------------------------------------------------ #

    def build(self, image_ids: list[int], vectors: np.ndarray) -> None:
        """Construit l'index depuis la liste des IDs et la matrice de vecteurs."""
        if len(image_ids) != vectors.shape[0]:
            raise ValueError("image_ids et vectors doivent avoir la même longueur.")

        self._image_ids = list(image_ids)
        self._matrix = vectors.astype(np.float32)
        self._dimension = vectors.shape[1]

        if self._requested_backend == "faiss":
            self._try_build_faiss()
        else:
            self._backend_used = "numpy"

        self._ready = True

    def _try_build_faiss(self) -> None:
        try:
            import faiss  # type: ignore[import]

            index = faiss.IndexFlatIP(self._dimension)
            index.add(self._matrix)
            self._faiss_index = index
            self._backend_used = "faiss"
        except ImportError:
            self._backend_used = "numpy"

    # ------------------------------------------------------------------ #
    # Ajout / suppression incrémentaux                                     #
    # ------------------------------------------------------------------ #

    def add(self, image_id: int, vector: np.ndarray) -> None:
        """Ajoute un vecteur à l'index en mémoire."""
        vec = vector.astype(np.float32).reshape(1, -1)
        if self._matrix is None:
            self._matrix = vec
            self._dimension = vec.shape[1]
        else:
            self._matrix = np.vstack([self._matrix, vec])
        self._image_ids.append(image_id)

        if self._backend_used == "faiss" and self._faiss_index is not None:
            self._faiss_index.add(vec)
        self._ready = True

    def remove(self, image_id: int) -> None:
        """Retire un vecteur de l'index (reconstruction partielle si FAISS)."""
        if image_id not in self._image_ids:
            return
        idx = self._image_ids.index(image_id)
        self._image_ids.pop(idx)
        if self._matrix is not None:
            self._matrix = np.delete(self._matrix, idx, axis=0)
            if self._matrix.shape[0] == 0:
                self._matrix = None

        # Reconstruction de l'index FAISS
        if self._backend_used == "faiss" and self._matrix is not None:
            self._try_build_faiss()

    # ------------------------------------------------------------------ #
    # Recherche                                                            #
    # ------------------------------------------------------------------ #

    def search(self, query: np.ndarray, top_k: int = 24) -> list[SearchResult]:
        """Retourne les top_k résultats triés par score décroissant."""
        if not self._ready or self._matrix is None or len(self._image_ids) == 0:
            return []

        q = query.astype(np.float32).reshape(1, -1)
        k = min(top_k, len(self._image_ids))

        if self._backend_used == "faiss" and self._faiss_index is not None:
            scores, indices = self._faiss_index.search(q, k)
            results = []
            for score, idx in zip(scores[0], indices[0]):
                if idx < 0:
                    continue
                results.append(SearchResult(
                    image_id=self._image_ids[idx],
                    score=float(np.clip(score, 0.0, 1.0)),
                ))
            return results
        else:
            return self._numpy_search(q, k)

    def _numpy_search(self, q: np.ndarray, top_k: int) -> list[SearchResult]:
        """Recherche par produit scalaire (== cosinus car vecteurs normalisés)."""
        scores = (self._matrix @ q.T).flatten()
        top_indices = np.argpartition(scores, -top_k)[-top_k:]
        top_indices = top_indices[np.argsort(-scores[top_indices])]
        return [
            SearchResult(
                image_id=self._image_ids[i],
                score=float(np.clip(scores[i], 0.0, 1.0)),
            )
            for i in top_indices
        ]

    # ------------------------------------------------------------------ #
    # Persistance                                                          #
    # ------------------------------------------------------------------ #

    def save(self) -> None:
        """Sauvegarde l'index sur disque."""
        meta = {
            "image_ids": self._image_ids,
            "backend": self._backend_used,
            "dimension": self._dimension,
        }
        with open(self.index_dir / self._META_FILE, "wb") as f:
            pickle.dump(meta, f)

        if self._matrix is not None:
            np.save(str(self.index_dir / self._INDEX_FILE), self._matrix)

    def load(self) -> bool:
        """Charge l'index depuis le disque. Retourne True si réussi."""
        meta_path = self.index_dir / self._META_FILE
        idx_path = self.index_dir / (self._INDEX_FILE + ".npy")

        if not meta_path.exists() or not idx_path.exists():
            return False

        try:
            with open(meta_path, "rb") as f:
                meta = pickle.load(f)
            self._image_ids = meta["image_ids"]
            self._dimension = meta.get("dimension")
            self._matrix = np.load(str(idx_path))
            self._backend_used = meta.get("backend", "numpy")

            if self._backend_used == "faiss" and self._dimension:
                self._try_build_faiss()

            self._ready = True
            return True
        except Exception:  # noqa: BLE001
            self._ready = False
            return False

    # ------------------------------------------------------------------ #
    # Méta                                                                 #
    # ------------------------------------------------------------------ #

    @property
    def is_ready(self) -> bool:
        return self._ready and self._matrix is not None

    @property
    def size(self) -> int:
        return len(self._image_ids)

    @property
    def dimension(self) -> int:
        return self._dimension or 0

    @property
    def backend(self) -> str:
        return self._backend_used
