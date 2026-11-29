from __future__ import annotations

import io
import json
from pathlib import Path
from types import SimpleNamespace

import pytest
from sqlalchemy import select

from app.extensions import db
from app.models import Category, ImageEmbedding, Product, ProductImage
from app.services.ingest_service import IngestService


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("post", "/api/v1/admin/auth/login"),
        ("post", "/api/v1/admin/auth/refresh"),
        ("get", "/api/v1/admin/me"),
    ],
)
def test_admin_auth_routes_are_removed(client, method, path):
    response = getattr(client, method)(path)
    assert response.status_code == 404


def test_admin_status_filter_is_applied_before_pagination(app, client):
    with app.app_context():
        category = db.session.execute(select(Category)).scalar_one()
        db.session.add_all(
            [
                Product(
                    sku="ACTIVE-001",
                    slug="active-001",
                    name="Actif",
                    description="",
                    price=10,
                    currency="EUR",
                    stock=1,
                    is_active=True,
                    category=category,
                ),
                Product(
                    sku="INACTIVE-001",
                    slug="inactive-001",
                    name="Inactif 1",
                    description="",
                    price=10,
                    currency="EUR",
                    stock=1,
                    is_active=False,
                    category=category,
                ),
                Product(
                    sku="INACTIVE-002",
                    slug="inactive-002",
                    name="Inactif 2",
                    description="",
                    price=10,
                    currency="EUR",
                    stock=1,
                    is_active=False,
                    category=category,
                ),
            ]
        )
        db.session.commit()

    response = client.get(
        "/api/v1/admin/products?is_active=false&per_page=1&page=2",
    )
    assert response.status_code == 200
    body = response.get_json()
    assert body["pagination"]["total"] == 2
    assert body["pagination"]["pages"] == 2
    assert len(body["items"]) == 1
    assert body["items"][0]["is_active"] is False
    assert body["facets"]["categories"][0]["count"] == 2


def test_admin_get_product_is_public_and_returns_inactive(app, client):
    with app.app_context():
        product = Product(
            sku="ADMIN-GET-001",
            slug="admin-get-001",
            name="Produit inactif",
            description="",
            price=10,
            currency="EUR",
            stock=0,
            is_active=False,
            category=db.session.execute(select(Category)).scalar_one(),
        )
        db.session.add(product)
        db.session.commit()
        product_id = product.id

    response = client.get(f"/api/v1/admin/products/{product_id}")
    assert response.status_code == 200
    body = response.get_json()
    assert body["id"] == product_id
    assert body["sku"] == "ADMIN-GET-001"
    assert body["is_active"] is False

    assert client.get("/api/v1/admin/products/999999").status_code == 404


def test_missing_embedding_stats_and_scope_use_primary_image(
    app, client, monkeypatch
):
    with app.app_context():
        category = db.session.execute(select(Category)).scalar_one()

        def embedding():
            return ImageEmbedding(
                extractor="test",
                dimension=1,
                metric="cosine",
                vector=b"\x00\x00\x80?",
            )

        indexed = Product(
            sku="INDEXED-001",
            slug="indexed-001",
            name="Indexé",
            description="",
            price=10,
            currency="EUR",
            stock=1,
            category=category,
            images=[
                ProductImage(
                    path="indexed.webp",
                    is_primary=True,
                    embedding=embedding(),
                )
            ],
        )
        missing = Product(
            sku="MISSING-001",
            slug="missing-001",
            name="Image principale manquante",
            description="",
            price=10,
            currency="EUR",
            stock=1,
            category=category,
            images=[
                ProductImage(path="missing-primary.webp", is_primary=True),
                ProductImage(
                    path="indexed-secondary.webp",
                    is_primary=False,
                    embedding=embedding(),
                ),
            ],
        )
        inactive = Product(
            sku="INACTIVE-EMBEDDING-001",
            slug="inactive-embedding-001",
            name="Inactif",
            description="",
            price=10,
            currency="EUR",
            stock=1,
            is_active=False,
            category=category,
        )
        db.session.add_all([indexed, missing, inactive])
        db.session.commit()
        indexed_id = indexed.id
        missing_id = missing.id

    response = client.get("/api/v1/admin/stats")
    assert response.status_code == 200
    stats = response.get_json()
    assert stats["images"] == 3
    assert stats["embeddings"] == 2
    assert stats["missing_embeddings"] == 1

    processed = []
    monkeypatch.setattr(
        IngestService,
        "ingest_product",
        lambda self, product: processed.append(product.id) or 1,
    )
    with app.app_context():
        result = IngestService(
            extractor=SimpleNamespace(name="test"),
            media_root=app.config["MEDIA_ROOT"],
        ).reindex(scope="missing")

    assert result["processed"] == 1
    assert processed == [missing_id]
    assert indexed_id not in processed


def test_update_rejects_malformed_json(app, client):
    with app.app_context():
        product = Product(
            sku="UPDATE-001",
            slug="update-001",
            name="À mettre à jour",
            description="",
            price=10,
            currency="EUR",
            stock=1,
            category=db.session.execute(select(Category)).scalar_one(),
        )
        db.session.add(product)
        db.session.commit()
        product_id = product.id

    response = client.put(
        f"/api/v1/admin/products/{product_id}",
        data='{"price":',
        content_type="application/json",
    )
    assert response.status_code == 400
    assert response.get_json()["error"]["code"] == "VALIDATION_ERROR"


def test_failed_create_removes_uploaded_media(app, client, product_payload, png_bytes):
    with app.app_context():
        db.session.add(
            Product(
                sku=product_payload["sku"],
                slug="existing-product",
                name="Existant",
                description="",
                price=10,
                currency="EUR",
                stock=1,
                category=db.session.execute(select(Category)).scalar_one(),
            )
        )
        db.session.commit()

    response = client.post(
        "/api/v1/admin/products",
        data={"payload": json.dumps(product_payload), "image": (io.BytesIO(png_bytes), "product.png")},
    )
    assert response.status_code == 409, response.get_json()
    assert list((Path(app.config["MEDIA_ROOT"]) / "products").glob("*")) == []


def test_duplicate_image_hashes_are_allowed(
    app, client, product_payload, png_bytes, monkeypatch
):
    monkeypatch.setattr("app.api.admin._sync_product_index", lambda product, reingest=False: None)

    first_payload = {**product_payload, "sku": "IMAGE-001", "name": "Image 1"}
    second_payload = {**product_payload, "sku": "IMAGE-002", "name": "Image 2"}
    for payload in (first_payload, second_payload):
        response = client.post(
            "/api/v1/admin/products",
            data={"payload": json.dumps(payload), "image": (io.BytesIO(png_bytes), "product.png")},
        )
        assert response.status_code == 201, response.get_json()

    with app.app_context():
        hashes = db.session.execute(select(ProductImage.sha256).order_by(ProductImage.id)).scalars().all()
    assert sorted(hash_value is None for hash_value in hashes) == [False, True]


def test_replacing_image_removes_old_media(
    app, client, product_payload, png_bytes, monkeypatch
):
    monkeypatch.setattr("app.api.admin._sync_product_index", lambda product, reingest=False: None)
    response = client.post(
        "/api/v1/admin/products",
        data={"payload": json.dumps(product_payload), "image": (io.BytesIO(png_bytes), "product.png")},
    )
    assert response.status_code == 201, response.get_json()
    product_id = response.get_json()["id"]

    with app.app_context():
        image = db.session.execute(select(ProductImage)).scalar_one()
        old_paths = [Path(app.config["MEDIA_ROOT"]) / image.path]
        if image.thumbnail_path:
            old_paths.append(Path(app.config["MEDIA_ROOT"]) / image.thumbnail_path)

    response = client.put(
        f"/api/v1/admin/products/{product_id}",
        data={"payload": json.dumps(product_payload), "image": (io.BytesIO(png_bytes), "replacement.png")},
    )
    assert response.status_code == 200
    assert all(not path.exists() for path in old_paths)

    with app.app_context():
        image = db.session.execute(select(ProductImage)).scalar_one()
        assert (Path(app.config["MEDIA_ROOT"]) / image.path).exists()
        assert (Path(app.config["MEDIA_ROOT"]) / image.thumbnail_path).exists()


def test_search_history_is_public(client):
    response = client.get("/api/v1/search/history")
    assert response.status_code == 200
    assert isinstance(response.get_json()["items"], list)


def test_text_search_rejects_non_string_query(client):
    response = client.post("/api/v1/search/text", json={"q": 42})
    assert response.status_code == 400
    assert response.get_json()["error"]["code"] == "VALIDATION_ERROR"


def test_security_headers_and_request_id_are_returned(client):
    response = client.get("/api/v1/categories", headers={"X-Request-ID": "request-123"})
    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "request-123"
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
