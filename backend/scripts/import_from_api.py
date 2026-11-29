"""
VisionCart — Import du catalogue depuis l'API publique DummyJSON.

Source : https://dummyjson.com/products  (aucune clé d'API requise)
         194 produits, 24 catégories, plusieurs images réelles par produit.

Usage :
    python scripts/import_from_api.py
    python scripts/import_from_api.py --limit 100 --images 2 --no-reindex

Ce script est idempotent : les produits déjà présents (même SKU) sont ignorés.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

API_BASE = "https://dummyjson.com"
USER_AGENT = "VisionCart/1.0 (+academic project)"
CURRENCY = "USD"
PAGE_SIZE = 100


# --------------------------------------------------------------------------- #
# Helpers HTTP                                                                 #
# --------------------------------------------------------------------------- #

def fetch_json(url: str, retries: int = 3) -> dict:
    """GET une URL JSON avec un User-Agent explicite et retries."""
    last_exc: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            last_exc = exc
            time.sleep(0.5 * (attempt + 1))
    raise RuntimeError(f"Échec de la requête {url!r} : {last_exc}")


def fetch_bytes(url: str) -> bytes | None:
    """Télécharge le contenu binaire d'une URL (image)."""
    try:
        req = urllib.request.Request(
            url, headers={"User-Agent": USER_AGENT, "Accept": "image/*"}
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read()
            return data if len(data) > 1024 else None
    except Exception as exc:  # noqa: BLE001
        print(f"    [WARN] Téléchargement échoué : {exc}")
        return None


# --------------------------------------------------------------------------- #
# Helpers texte                                                                #
# --------------------------------------------------------------------------- #

def slugify(text: str) -> str:
    slug = text.lower().strip()
    slug = re.sub(r"[^\w\s-]", "", slug)
    slug = re.sub(r"[\s_-]+", "-", slug)
    return slug.strip("-") or "item"


def prettify_category(name: str) -> str:
    """'home-decoration' -> 'Home Decoration'."""
    return name.replace("-", " ").replace("_", " ").strip().title()


# --------------------------------------------------------------------------- #
# Récupération DummyJSON                                                       #
# --------------------------------------------------------------------------- #

def fetch_categories() -> list[dict]:
    """Retourne [{slug, name}] — gère les deux formats de l'API."""
    data = fetch_json(f"{API_BASE}/products/categories")
    raw = data if isinstance(data, list) else data.get("categories", [])
    result: list[dict] = []
    for item in raw:
        if isinstance(item, str):
            result.append({"slug": slugify(item), "name": prettify_category(item)})
        else:
            result.append({
                "slug": slugify(item.get("slug") or item.get("name", "")),
                "name": prettify_category(item.get("name") or item.get("slug", "")),
            })
    return result


def fetch_all_products(limit: int | None = None) -> list[dict]:
    """Pagine sur /products jusqu'à récupérer tous les produits (ou `limit`)."""
    products: list[dict] = []
    skip = 0
    total = None
    while True:
        url = f"{API_BASE}/products?limit={PAGE_SIZE}&skip={skip}"
        data = fetch_json(url)
        batch = data.get("products", [])
        total = data.get("total", total or 0)
        if not batch:
            break
        products.extend(batch)
        skip += len(batch)
        if limit and len(products) >= limit:
            return products[:limit]
        if skip >= total:
            break
        time.sleep(0.2)
    return products


# --------------------------------------------------------------------------- #
# Import principal                                                             #
# --------------------------------------------------------------------------- #

def run(
    limit: int | None = None,
    images_per_product: int = 3,
    reindex: bool = True,
    purge: bool = False,
) -> None:
    db_path = Path(__file__).parent.parent / "var" / "visioncart.db"
    db_path.parent.mkdir(parents=True, exist_ok=True)
    media_root = Path(__file__).parent.parent / "data" / "media"

    os.environ.setdefault("DATABASE_URL", f"sqlite:///{db_path.as_posix()}")
    os.environ.setdefault("MEDIA_ROOT", str(media_root))
    os.environ.setdefault("INDEX_DIR", str(Path(__file__).parent.parent / "data" / "index"))
    os.chdir(Path(__file__).parent.parent)

    from sqlalchemy import delete, select

    from app import create_app
    from app.extensions import db
    from app.models import Brand, Category, ImageEmbedding, Product, ProductImage
    from app.services.image_service import ImageService

    app = create_app("development")

    print("Récupération du catalogue DummyJSON…")
    categories = fetch_categories()
    products = fetch_all_products(limit=limit)
    print(f"  {len(categories)} catégories, {len(products)} produits reçus de l'API.\n")

    with app.app_context():
        db.create_all()

        # --- Purge du catalogue existant (produits codés en dur, etc.) ---
        if purge:
            print("Purge du catalogue existant…")
            db.session.execute(delete(ImageEmbedding))
            db.session.execute(delete(ProductImage))
            db.session.execute(delete(Product))
            db.session.execute(delete(Brand))
            db.session.execute(delete(Category))
            db.session.commit()

            products_dir = Path(app.config["MEDIA_ROOT"]) / "products"
            removed = 0
            if products_dir.exists():
                for f in products_dir.iterdir():
                    if f.is_file():
                        f.unlink(missing_ok=True)
                        removed += 1
            print(f"  {removed} fichiers média supprimés.\n")

        image_svc = ImageService(
            media_root=str(app.config["MEDIA_ROOT"]),
            max_bytes=20 * 1024 * 1024,
            allowed_mimes=["image/jpeg", "image/png", "image/webp", "image/bmp"],
            min_dimension=32,
            max_dimension=10000,
        )

        # --- Catégories ---
        cat_by_slug: dict[str, Category] = {}
        for position, cat in enumerate(categories, start=1):
            existing = db.session.execute(
                select(Category).where(Category.slug == cat["slug"])
            ).scalar_one_or_none()
            if not existing:
                existing = Category(
                    slug=cat["slug"], name=cat["name"],
                    description=f"Produits — {cat['name']}", position=position,
                )
                db.session.add(existing)
            cat_by_slug[cat["slug"]] = existing
        db.session.commit()
        print(f"  Catégories : {len(cat_by_slug)}")

        # --- Marques (déduites des produits) ---
        brand_by_slug: dict[str, Brand] = {}
        for item in products:
            brand_name = (item.get("brand") or "").strip()
            if not brand_name:
                continue
            bslug = slugify(brand_name)
            if bslug in brand_by_slug:
                continue
            existing = db.session.execute(
                select(Brand).where(Brand.slug == bslug)
            ).scalar_one_or_none()
            if not existing:
                existing = Brand(slug=bslug, name=brand_name)
                db.session.add(existing)
            brand_by_slug[bslug] = existing
        db.session.commit()
        print(f"  Marques  : {len(brand_by_slug)}")

        # Hash déjà présents en base (contrainte unique sha256)
        used_sha: set[str] = set(
            db.session.execute(
                select(ProductImage.sha256).where(ProductImage.sha256.is_not(None))
            ).scalars().all()
        )

        created = skipped = 0
        images_added = images_failed = 0

        for item in products:
            sku = f"DJ-{int(item['id']):04d}"
            exists = db.session.execute(
                select(Product).where(Product.sku == sku)
            ).scalar_one_or_none()
            if exists:
                skipped += 1
                continue

            cat = cat_by_slug.get(slugify(item.get("category", "")))
            brand = brand_by_slug.get(slugify(item.get("brand") or ""))

            slug = f"{slugify(item['title'])}-{int(item['id'])}"
            product = Product(
                sku=sku,
                slug=slug,
                name=item["title"],
                description=item.get("description", ""),
                price=float(item.get("price", 0)),
                currency=CURRENCY,
                stock=int(item.get("stock", 0)),
                rating=float(item["rating"]) if item.get("rating") is not None else None,
                is_active=True,
                category=cat,
                brand=brand,
            )
            db.session.add(product)
            db.session.flush()

            urls = list(item.get("images") or [])
            thumb = item.get("thumbnail")
            if not urls and thumb:
                urls = [thumb]

            stored = 0
            for url in urls[:images_per_product]:
                data = fetch_bytes(url)
                if not data:
                    images_failed += 1
                    continue
                try:
                    info = image_svc.validate_and_store(data, f"{sku}.jpg")
                except Exception as exc:  # noqa: BLE001
                    images_failed += 1
                    print(f"    [WARN] {sku} : image ignorée ({exc})")
                    continue
                duplicate = info.sha256 in used_sha
                if not duplicate:
                    used_sha.add(info.sha256)
                db.session.add(ProductImage(
                    product_id=product.id,
                    path=info.path,
                    thumbnail_path=info.thumbnail_path,
                    width=info.width,
                    height=info.height,
                    bytes=info.size_bytes,
                    mime=info.mime,
                    sha256=None if duplicate else info.sha256,
                    is_primary=(stored == 0),
                ))
                stored += 1
                images_added += 1
                time.sleep(0.1)

            db.session.commit()
            created += 1
            if created % 25 == 0 or created == 1:
                print(f"  … {created} produits importés ({images_added} images)")

        print(
            f"\nProduits : {created} créés, {skipped} déjà présents | "
            f"Images : {images_added} stockées, {images_failed} échecs."
        )

        # --- Ré-indexation CBIR ---
        if reindex and images_added > 0:
            print("\nReconstruction de l'index CBIR…")
            from app.services.ingest_service import IngestService
            from app.services.search_service import SearchService

            SearchService.reset_instance()
            svc = SearchService.get_instance(app.config)
            ingest = IngestService(
                extractor=svc.extractor, media_root=app.config["MEDIA_ROOT"]
            )
            result = ingest.reindex(scope="all", force=True)
            print(f"  Embeddings : {result['processed']} calculés ({result['took_ms']:.0f} ms)")

            ids, matrix = ingest.build_index_from_db()
            if len(ids) > 0:
                svc.index.build(ids, matrix)
                svc.index.save()
                print(
                    f"  Index : {len(ids)} vecteurs "
                    f"{svc.extractor.embedding_dim}d | backend={svc.index.backend}"
                )


def main() -> None:
    parser = argparse.ArgumentParser(description="Importe le catalogue DummyJSON dans VisionCart.")
    parser.add_argument("--limit", type=int, default=None, help="Nombre max de produits à importer.")
    parser.add_argument("--images", type=int, default=3, help="Images téléchargées par produit.")
    parser.add_argument("--no-reindex", action="store_true", help="Ne pas reconstruire l'index CBIR.")
    parser.add_argument(
        "--purge", action="store_true",
        help="Supprime le catalogue existant (produits codés en dur) avant l'import.",
    )
    args = parser.parse_args()
    run(
        limit=args.limit,
        images_per_product=args.images,
        reindex=not args.no_reindex,
        purge=args.purge,
    )


if __name__ == "__main__":
    main()
