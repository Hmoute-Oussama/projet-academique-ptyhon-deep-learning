"""
VisionCart — Classe de base pour les extracteurs.
Inclut le support de la test-time augmentation (TTA).
"""

from __future__ import annotations

from abc import ABC, abstractmethod

import numpy as np
from PIL import Image as PILImage


class BaseExtractor(ABC):
    """Interface commune à tous les extracteurs de caractéristiques."""

    name: str = "base"
    embedding_dim: int = 0
    # Active la TTA (test-time augmentation) : multiple crops + flip
    use_tta: bool = True

    @abstractmethod
    def _extract_single(self, image: PILImage.Image) -> np.ndarray:
        """Extrait un vecteur depuis une seule image. À implémenter par les sous-classes."""
        ...

    def extract(self, image: PILImage.Image) -> np.ndarray:
        """
        Extrait le vecteur de caractéristiques, avec TTA si activée.
        TTA = moyenne de plusieurs versions de l'image (centre, flip, crops décalés).
        """
        if not self.use_tta:
            return self._extract_single(image)

        # Générer les variantes
        variants = self._generate_tta_variants(image)
        vectors = [self._extract_single(v) for v in variants]
        avg = np.mean(vectors, axis=0)
        # Re-normalisation L2 après moyenne
        norm = np.linalg.norm(avg)
        if norm > 1e-9:
            avg /= norm
        return avg.astype(np.float32)

    def _generate_tta_variants(self, image: PILImage.Image) -> list[PILImage.Image]:
        """Génère les variantes pour la TTA : original, flip horizontal, + 2 crops."""
        variants = [image]
        # Flip horizontal
        try:
            flipped = image.transpose(PILImage.FLIP_LEFT_RIGHT)
            variants.append(flipped)
        except Exception:
            pass
        # Crop centré légèrement décalé (10% vers la droite)
        try:
            w, h = image.size
            cropped = image.crop((int(w * 0.1), 0, w, h))
            cropped = cropped.resize((w, h))
            variants.append(cropped)
        except Exception:
            pass
        # Crop centré légèrement décalé (10% vers le bas)
        try:
            w, h = image.size
            cropped2 = image.crop((0, int(h * 0.1), w, h))
            cropped2 = cropped2.resize((w, h))
            variants.append(cropped2)
        except Exception:
            pass
        return variants

    def extract_bytes(self, file_data: bytes) -> np.ndarray:
        """Ouvre l'image depuis des bytes et extrait le vecteur."""
        import io
        img = PILImage.open(io.BytesIO(file_data)).convert("RGB")
        return self.extract(img)

    def is_ready(self) -> bool:
        return True
