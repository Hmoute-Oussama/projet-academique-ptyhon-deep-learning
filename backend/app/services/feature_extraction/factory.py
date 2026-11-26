"""
VisionCart — Fabrique d'extracteurs.
Extracteurs disponibles :
  - clip            : CLIP ViT-B/32 (512d, meilleur pour la similarité sémantique)
  - resnet50_multilayer : ResNet50 multi-couches (3072d, avec TTA)
  - resnet50        : ResNet50 standard (2048d)
  - mobilenet_v3_large : MobileNetV3 (960d)
  - classical       : Descripteurs classiques (512d, sans torch)
"""

from __future__ import annotations

from .base import BaseExtractor


def get_extractor(
    name: str = "clip",
    device: str = "cpu",
    weights_dir: str | None = None,
) -> BaseExtractor:
    """
    Retourne l'extracteur correspondant au nom.
    Replie sur ClassicalExtractor si torch n'est pas disponible.
    """
    name = name.lower()

    if name == "classical":
        from .classical import ClassicalExtractor
        return ClassicalExtractor()

    # Tentative de chargement PyTorch
    try:
        import torch  # noqa: F401

        if name == "clip":
            from .cnn import CLIPExtractor
            return CLIPExtractor(device=_resolve_device(device), weights_dir=weights_dir)

        if name == "resnet50_multilayer":
            from .cnn import ResNet50Extractor
            return ResNet50Extractor(device=_resolve_device(device), weights_dir=weights_dir)

        if name == "mobilenet_v3_large":
            from .cnn import MobileNetV3Extractor
            return MobileNetV3Extractor(device=_resolve_device(device), weights_dir=weights_dir)

        # resnet50 par défaut (simple)
        from .cnn import ResNet50SimpleExtractor
        return ResNet50SimpleExtractor(device=_resolve_device(device), weights_dir=weights_dir)

    except ImportError as exc:
        import warnings
        warnings.warn(
            f"Extracteur '{name}' non disponible ({exc}) — repli sur ClassicalExtractor.",
            stacklevel=2,
        )
        from .classical import ClassicalExtractor
        return ClassicalExtractor()


def _resolve_device(device: str) -> str:
    if device == "auto":
        try:
            import torch  # noqa: F401
            return "cuda" if torch.cuda.is_available() else "cpu"
        except ImportError:
            return "cpu"
    return device
