from __future__ import annotations

import pytest

from app import create_app
from app.extensions import db
from app.models import Category
from app.services.search_service import SearchService


@pytest.fixture
def app(tmp_path):
    SearchService.reset_instance()
    application = create_app("testing")
    application.config.update(
        SQLALCHEMY_DATABASE_URI=f"sqlite:///{(tmp_path / 'test.db').as_posix()}",
        MEDIA_ROOT=str(tmp_path / "media"),
        INDEX_DIR=str(tmp_path / "index"),
        RATELIMIT_ENABLED=False,
    )

    with application.app_context():
        db.create_all()
        db.session.add(Category(slug="electronics", name="Électronique", position=0))
        db.session.commit()

    yield application

    with application.app_context():
        db.session.remove()
        db.engine.dispose()
    SearchService.reset_instance()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def product_payload():
    return {
        "sku": "TEST-001",
        "name": "Produit de test",
        "description": "Description de test",
        "price": 19.99,
        "currency": "EUR",
        "stock": 5,
        "rating": 4.5,
        "category_slug": "electronics",
        "brand_slug": None,
        "is_active": True,
    }


@pytest.fixture
def png_bytes():
    import io

    from PIL import Image

    buffer = io.BytesIO()
    Image.new("RGB", (64, 64), "white").save(buffer, format="PNG")
    return buffer.getvalue()
