"""
VisionCart — Extracteurs CNN : ResNet50 (multi-couches), MobileNetV3, CLIP.
Nécessite PyTorch + torchvision (requirements-ml.txt).
CLIP nécessite open_clip_torch.
"""

from __future__ import annotations

import numpy as np
from PIL.Image import Image as PILImage

from .base import BaseExtractor

# Prétraitement ImageNet standard
_MEAN = [0.485, 0.456, 0.406]
_STD = [0.229, 0.224, 0.225]


def _build_transforms(size: int = 256, crop: int = 224):
    from torchvision import transforms

    return transforms.Compose([
        transforms.Resize(size),
        transforms.CenterCrop(crop),
        transforms.ToTensor(),
        transforms.Normalize(mean=_MEAN, std=_STD),
    ])


class ResNet50Extractor(BaseExtractor):
    """
    ResNet50 — combine les features de layer3 (1024d) et layer4 (2048d).
    Concaténation → 3072d pour une représentation visuelle plus riche.
    """

    name = "resnet50_multilayer"
    embedding_dim = 3072

    def __init__(self, device: str = "cpu", weights_dir: str | None = None) -> None:
        import torch
        import torchvision.models as models

        self._device = torch.device(device)
        backbone = models.resnet50(weights=models.ResNet50_Weights.IMAGENET1K_V2)
        # Décomposer pour accéder aux couches intermédiaires
        self._stem = torch.nn.Sequential(
            backbone.conv1, backbone.bn1, backbone.relu, backbone.maxpool
        )
        self._layer1 = backbone.layer1  # 256d
        self._layer2 = backbone.layer2  # 512d
        self._layer3 = backbone.layer3  # 1024d
        self._layer4 = backbone.layer4  # 2048d
        self._pool = torch.nn.AdaptiveAvgPool2d(1)

        for module in [self._stem, self._layer1, self._layer2, self._layer3, self._layer4, self._pool]:
            module.eval()
            module.to(self._device)

        self._transforms = _build_transforms()

    def _extract_single(self, image: PILImage) -> np.ndarray:
        import torch

        tensor = self._transforms(image).unsqueeze(0).to(self._device)
        with torch.no_grad():
            x = self._stem(tensor)
            x = self._layer1(x)
            x = self._layer2(x)
            feat_early = self._pool(self._layer3(x)).squeeze(-1).squeeze(-1)  # 1024d
            feat_late = self._pool(self._layer4(self._layer3(x))).squeeze(-1).squeeze(-1)  # 2048d

        # Concaténer layer3 + layer4
        vec = torch.cat([feat_early, feat_late], dim=1).squeeze().cpu().numpy().astype(np.float32)
        norm = np.linalg.norm(vec)
        if norm > 1e-9:
            vec /= norm
        return vec


class ResNet50SimpleExtractor(BaseExtractor):
    """ResNet50 standard — global average pooling → 2048d (sans TTA)."""

    name = "resnet50"
    embedding_dim = 2048
    use_tta = False

    def __init__(self, device: str = "cpu", weights_dir: str | None = None) -> None:
        import torch
        import torchvision.models as models

        self._device = torch.device(device)
        backbone = models.resnet50(weights=models.ResNet50_Weights.IMAGENET1K_V2)
        self._model = torch.nn.Sequential(*list(backbone.children())[:-1])
        self._model.eval()
        self._model.to(self._device)
        self._transforms = _build_transforms()

    def _extract_single(self, image: PILImage) -> np.ndarray:
        import torch

        tensor = self._transforms(image).unsqueeze(0).to(self._device)
        with torch.no_grad():
            feat = self._model(tensor)
        vec = feat.squeeze().cpu().numpy().astype(np.float32)
        norm = np.linalg.norm(vec)
        if norm > 1e-9:
            vec /= norm
        return vec


class MobileNetV3Extractor(BaseExtractor):
    """MobileNetV3-Large — global average pooling → 960d."""

    name = "mobilenet_v3_large"
    embedding_dim = 960
    use_tta = False

    def __init__(self, device: str = "cpu", weights_dir: str | None = None) -> None:
        import torch
        import torchvision.models as models

        self._device = torch.device(device)
        backbone = models.mobilenet_v3_large(
            weights=models.MobileNet_V3_Large_Weights.IMAGENET1K_V2
        )
        self._features = backbone.features
        self._avgpool = backbone.avgpool
        self._features.eval()
        self._avgpool.eval()
        self._features.to(self._device)
        self._avgpool.to(self._device)
        self._transforms = _build_transforms()

    def _extract_single(self, image: PILImage) -> np.ndarray:
        import torch

        tensor = self._transforms(image).unsqueeze(0).to(self._device)
        with torch.no_grad():
            feat = self._features(tensor)
            feat = self._avgpool(feat)
        vec = feat.squeeze().cpu().numpy().astype(np.float32)
        norm = np.linalg.norm(vec)
        if norm > 1e-9:
            vec /= norm
        return vec


class CLIPExtractor(BaseExtractor):
    """
    CLIP ViT-B/32 — 512d, optimisé pour la similarité sémantique.
    Mieux adapté à la recherche par image que ResNet50.
    Nécessite : pip install open_clip_torch
    """

    name = "clip"
    embedding_dim = 512
    use_tta = True

    def __init__(self, device: str = "cpu", weights_dir: str | None = None) -> None:
        import torch
        import open_clip

        self._device = torch.device(device)
        model, _, self._preprocess = open_clip.create_model_and_transforms(
            "ViT-B-32", pretrained="openai"
        )
        self._model = model
        self._model.eval()
        self._model.to(self._device)

    def _extract_single(self, image: PILImage) -> np.ndarray:
        import torch

        tensor = self._preprocess(image).unsqueeze(0).to(self._device)
        with torch.no_grad():
            feat = self._model.encode_image(tensor)
        vec = feat.squeeze().cpu().numpy().astype(np.float32)
        norm = np.linalg.norm(vec)
        if norm > 1e-9:
            vec /= norm
        return vec
