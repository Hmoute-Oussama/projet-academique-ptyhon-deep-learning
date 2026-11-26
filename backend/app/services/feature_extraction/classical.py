"""
VisionCart — Extracteur classique (sans PyTorch) :
  histogrammes HSV + moments colorimétriques + HOG-lite.
  Dimension : 512.
"""

from __future__ import annotations

import numpy as np
from PIL.Image import Image

from .base import BaseExtractor


class ClassicalExtractor(BaseExtractor):
    """Extracteur basé sur des descripteurs classiques (repli sans torch)."""

    name = "classical"
    embedding_dim = 512
    use_tta = False

    # Nombre de bins pour l'histogramme HSV
    _H_BINS = 36
    _S_BINS = 32
    _V_BINS = 32

    def _extract_single(self, image: Image) -> np.ndarray:
        import colorsys

        rgb = image.resize((224, 224)).convert("RGB")
        arr = np.array(rgb, dtype=np.float32) / 255.0

        # 1. Histogramme de Teinte (H)
        h_vals = np.apply_along_axis(
            lambda px: colorsys.rgb_to_hsv(px[0], px[1], px[2])[0],
            2,
            arr,
        ).flatten()
        hist_h, _ = np.histogram(h_vals, bins=self._H_BINS, range=(0.0, 1.0))

        # 2. Histogramme de Saturation (S)
        s_vals = np.apply_along_axis(
            lambda px: colorsys.rgb_to_hsv(px[0], px[1], px[2])[1],
            2,
            arr,
        ).flatten()
        hist_s, _ = np.histogram(s_vals, bins=self._S_BINS, range=(0.0, 1.0))

        # 3. Histogramme de Valeur (V)
        v_vals = arr.mean(axis=2).flatten()
        hist_v, _ = np.histogram(v_vals, bins=self._V_BINS, range=(0.0, 1.0))

        # 4. Moments colorimétriques (mean, std par canal RGB) → 6 valeurs
        moments = np.concatenate([arr.mean(axis=(0, 1)), arr.std(axis=(0, 1))])

        # 5. HOG-lite : gradients horizontaux et verticaux agrégés en grille 8×8
        gray = arr.mean(axis=2)
        gx = np.diff(gray, axis=1, prepend=gray[:, :1])
        gy = np.diff(gray, axis=0, prepend=gray[:1, :])
        mag = np.sqrt(gx**2 + gy**2)
        # Réduction en grille 8×8 → 64 valeurs
        grid_h, grid_w = 8, 8
        h, w = mag.shape
        hog = np.array([
            mag[i * h // grid_h:(i + 1) * h // grid_h,
                j * w // grid_w:(j + 1) * w // grid_w].mean()
            for i in range(grid_h)
            for j in range(grid_w)
        ])

        # Concaténation
        raw = np.concatenate([hist_h, hist_s, hist_v, moments, hog]).astype(np.float32)

        # Rembourrage ou troncature pour atteindre embedding_dim
        if raw.size < self.embedding_dim:
            raw = np.pad(raw, (0, self.embedding_dim - raw.size))
        else:
            raw = raw[: self.embedding_dim]

        # Normalisation L2
        norm = np.linalg.norm(raw)
        if norm > 1e-9:
            raw /= norm
        return raw
