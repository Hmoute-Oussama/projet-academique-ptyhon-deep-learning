"""
VisionCart — Service de gestion des images (validation, stockage, miniatures).
"""

from __future__ import annotations

import hashlib
import io
import os
import uuid
from pathlib import Path
from typing import NamedTuple

from PIL import Image as PILImage
from PIL import UnidentifiedImageError

from ..errors import (
    InvalidImageError,
    ImageTooSmallError,
    PayloadTooLargeError,
    UnsupportedMediaTypeError,
)


class ImageInfo(NamedTuple):
    path: str           # chemin relatif depuis MEDIA_ROOT
    thumbnail_path: str | None
    width: int
    height: int
    size_bytes: int
    mime: str
    sha256: str


class ImageService:
    """Validation, stockage et génération de miniatures."""

    THUMBNAIL_SIZE = (256, 256)
    THUMBNAIL_SUFFIX = "_thumb"

    def __init__(
        self,
        media_root: str,
        max_bytes: int = 5 * 1024 * 1024,
        allowed_mimes: list[str] | None = None,
        min_dimension: int = 64,
        max_dimension: int = 8000,
    ) -> None:
        self.media_root = Path(media_root).resolve()
        self.max_bytes = max_bytes
        self.allowed_mimes = allowed_mimes or [
            "image/jpeg", "image/png", "image/webp", "image/bmp"
        ]
        self.min_dimension = min_dimension
        self.max_dimension = max_dimension
        self.products_dir = self.media_root / "products"
        self.products_dir.mkdir(parents=True, exist_ok=True)

    # --- Extension MIME → ext fichier ---
    _MIME_EXT: dict[str, str] = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/bmp": ".bmp",
    }

    def validate_and_store(
        self, file_data: bytes, original_filename: str = "upload"
    ) -> ImageInfo:
        """Valide une image et la persiste dans MEDIA_ROOT/products/."""
        # 1. Taille
        if len(file_data) > self.max_bytes:
            raise PayloadTooLargeError(
                f"Le fichier dépasse la taille maximale autorisée ({self.max_bytes // 1024} Ko)."
            )

        # 2. Ouverture Pillow — détection MIME + intégrité
        try:
            img = PILImage.open(io.BytesIO(file_data))
            img.verify()  # détecte les fichiers corrompus
            # Re-open après verify() car l'image est consommée
            img = PILImage.open(io.BytesIO(file_data))
        except (UnidentifiedImageError, Exception) as exc:
            raise InvalidImageError(
                "Le fichier fourni n'est pas une image valide ou est corrompu."
            ) from exc

        # 3. MIME
        fmt = (img.format or "").upper()
        fmt_to_mime = {
            "JPEG": "image/jpeg",
            "PNG": "image/png",
            "WEBP": "image/webp",
            "BMP": "image/bmp",
        }
        mime = fmt_to_mime.get(fmt)
        if not mime or mime not in self.allowed_mimes:
            raise UnsupportedMediaTypeError(
                f"Format d'image non supporté : {fmt!r}. "
                f"Formats acceptés : {', '.join(self.allowed_mimes)}."
            )

        # 4. Protection « decompression bomb »
        w, h = img.size
        if w > self.max_dimension or h > self.max_dimension:
            raise InvalidImageError(
                f"L'image est trop grande ({w}×{h} px). "
                f"Dimension maximale : {self.max_dimension} px."
            )

        # 5. Dimension minimale
        if w < self.min_dimension or h < self.min_dimension:
            raise ImageTooSmallError(
                f"L'image est trop petite ({w}×{h} px). "
                f"Dimension minimale : {self.min_dimension} px."
            )

        # 6. SHA-256 pour déduplication
        sha256 = hashlib.sha256(file_data).hexdigest()

        # 7. Conversion RGB si besoin (RGBA, P, …)
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")

        # 8. Sauvegarde image principale
        ext = self._MIME_EXT.get(mime, ".jpg")
        unique_name = f"{uuid.uuid4().hex}{ext}"
        dest_path = self.products_dir / unique_name
        img.save(str(dest_path), quality=90)

        # 9. Miniature
        thumb_path: str | None = None
        try:
            thumb = img.copy()
            thumb.thumbnail(self.THUMBNAIL_SIZE, PILImage.LANCZOS)
            thumb_name = f"{dest_path.stem}{self.THUMBNAIL_SUFFIX}{ext}"
            thumb_dest = self.products_dir / thumb_name
            thumb.save(str(thumb_dest), quality=85)
            thumb_path = str(Path("products") / thumb_name)
        except Exception:  # noqa: BLE001
            pass  # miniature non critique

        rel_path = str(Path("products") / unique_name)
        return ImageInfo(
            path=rel_path,
            thumbnail_path=thumb_path,
            width=img.size[0],
            height=img.size[1],
            size_bytes=len(file_data),
            mime=mime,
            sha256=sha256,
        )

    def delete(self, relative_path: str) -> None:
        """Supprime un fichier image du disque (ne lève pas d'erreur si absent)."""
        full = self.media_root / relative_path
        try:
            full.unlink(missing_ok=True)
        except Exception:  # noqa: BLE001
            pass

    def open_pil(self, file_data: bytes) -> PILImage.Image:
        """Ouvre une image PIL depuis des bytes bruts (pour l'extraction de features)."""
        try:
            img = PILImage.open(io.BytesIO(file_data))
            if img.mode != "RGB":
                img = img.convert("RGB")
            return img
        except Exception as exc:
            raise InvalidImageError("Impossible d'ouvrir l'image pour l'extraction.") from exc

    def get_total_media_bytes(self) -> int:
        """Calcule la taille totale des fichiers média."""
        total = 0
        for p in self.media_root.rglob("*"):
            if p.is_file():
                total += p.stat().st_size
        return total
