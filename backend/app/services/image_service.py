"""
VisionCart — Service de gestion des images (validation, stockage, miniatures).
"""

from __future__ import annotations

import hashlib
import io
import uuid
from contextlib import suppress
from pathlib import Path
from typing import ClassVar, NamedTuple

from PIL import Image as PILImage

from ..errors import (
    ImageTooSmallError,
    InvalidImageError,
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

    THUMBNAIL_SIZE = (512, 512)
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
    _MIME_EXT: ClassVar[dict[str, str]] = {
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
        except Exception as exc:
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

        # 7. Aplatir la transparence sur blanc pour éviter un fond noir.
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            rgba = img.convert("RGBA")
            background = PILImage.new("RGB", rgba.size, "white")
            background.paste(rgba, mask=rgba.getchannel("A"))
            img = background
        elif img.mode != "RGB":
            img = img.convert("RGB")

        # 8. Sauvegarde image principale
        ext = self._MIME_EXT.get(mime, ".jpg")
        unique_name = f"{uuid.uuid4().hex}{ext}"
        dest_path = self.products_dir / unique_name
        img.save(str(dest_path), quality=90)

        # 9. Miniature
        thumb_path: str | None = None
        with suppress(Exception):
            thumb = img.copy()
            thumb.thumbnail(self.THUMBNAIL_SIZE, PILImage.Resampling.LANCZOS)
            thumb_name = f"{dest_path.stem}{self.THUMBNAIL_SUFFIX}{ext}"
            thumb_dest = self.products_dir / thumb_name
            thumb.save(str(thumb_dest), quality=90, method=6)
            thumb_path = str(Path("products") / thumb_name)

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
        with suppress(Exception):
            full.unlink(missing_ok=True)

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
