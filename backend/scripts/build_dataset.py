"""
VisionCart — Téléchargement de vraies images produits depuis Wikimedia Commons.
API gratuite, fiable, sans clé d'API. Retourne des photos réelles.
"""
from __future__ import annotations
import hashlib, json, os, sys, time, urllib.request, urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

PRODUCT_KEYWORDS: list[str] = [
    "Canon EOS camera", "Sony headphones", "Samsung smartphone", "MacBook laptop",
    "OLED television", "Bluetooth speaker", "GoPro action camera", "iPad tablet",
    "Nike sneakers", "Adidas running shoes", "Levi jeans denim", "North Face jacket",
    "cashmere sweater", "yoga leggings", "Patagonia fleece jacket", "New Balance sneakers",
    "Dyson vacuum cleaner", "Nespresso coffee machine", "Instant Pot pressure cooker",
    "KitchenAid stand mixer", "Philips smart light bulb", "iRobot Roomba robot vacuum",
    "Vitamix blender", "Dyson air purifier",
    "Trek road bike bicycle", "Wilson tennis racket", "yoga mat exercise",
    "dumbbells weights gym", "Garmin GPS running watch", "inflatable kayak",
    "surfboard surfing", "Polar fitness watch",
    "book hardcover", "book reading", "fantasy book Lord Rings", "Python programming book",
    "industrial design book", "history book Sapiens", "Le Petit Prince book", "programming code book",
    "luxury face cream jar", "Dyson Airwrap hair styler", "lipstick makeup cosmetics",
    "CeraVe moisturizer skincare", "hair treatment serum bottle", "foundation makeup bottle",
    "face serum dropper skincare", "makeup remover balm cleanser",
]


def search_wikimedia(keywords: str, limit: int = 5) -> list[str]:
    """Cherche des images sur Wikimedia Commons et retourne les URLs de thumbnails."""
    search = urllib.parse.quote(f"filetype:bitmap {keywords}")
    url = (
        f"https://commons.wikimedia.org/w/api.php?action=query"
        f"&generator=search&gsrsearch={search}"
        f"&gsrnamespace=6&gsrlimit={limit}"
        f"&prop=imageinfo&iiprop=url|mime&iiurlwidth=512&format=json"
    )
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "VisionCart/1.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read())
        pages = data.get("query", {}).get("pages", {})
        results = []
        for page in pages.values():
            info = page.get("imageinfo", [{}])[0]
            mime = info.get("mime", "")
            if mime in ("image/jpeg", "image/png", "image/webp"):
                thumb = info.get("thumburl")
                if thumb:
                    results.append(thumb)
        return results
    except Exception as exc:
        print(f"  [WARN] Search '{keywords}': {exc}")
    return []


def download_image(url: str) -> bytes | None:
    """Télécharge une image depuis une URL."""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "VisionCart/1.0", "Accept": "image/*"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read()
            if len(data) > 2000:
                return data
    except Exception as exc:
        print(f"  [WARN] Download: {exc}")
    return None


def run(limit: int = 48) -> None:
    db_path = Path(__file__).parent.parent / "var" / "visioncart.db"
    os.environ.setdefault("DATABASE_URL", f"sqlite:///{db_path}")
    media_root = Path(__file__).parent.parent / "data" / "media"
    os.environ.setdefault("MEDIA_ROOT", str(media_root))
    os.environ.setdefault("INDEX_DIR", str(Path(__file__).parent.parent / "data" / "index"))

    from app import create_app
    from app.extensions import db
    from app.models import Product, ProductImage
    from app.services.image_service import ImageService
    from sqlalchemy import select
    from sqlalchemy.orm import joinedload

    app = create_app("development")

    with app.app_context():
        image_svc = ImageService(
            media_root=str(app.config["MEDIA_ROOT"]),
            max_bytes=20 * 1024 * 1024,
            allowed_mimes=["image/jpeg", "image/png", "image/webp", "image/bmp"],
            min_dimension=32, max_dimension=10000,
        )

        products = (
            db.session.execute(
                select(Product)
                .options(joinedload(Product.images).joinedload(ProductImage.embedding))
                .where(Product.is_active == True)  # noqa: E712
                .order_by(Product.id).limit(limit)
            ).unique().scalars().all()
        )

        print(f"Téléchargement de vraies photos pour {len(products)} produits…\n")
        updated = failed = 0
        used_sha256: set[str] = set()

        for idx, product in enumerate(products):
            primary = product.primary_image
            keywords = PRODUCT_KEYWORDS[idx % len(PRODUCT_KEYWORDS)]

            # 1. Chercher sur Wikimedia
            thumb_urls = search_wikimedia(keywords, limit=5)
            if not thumb_urls:
                # Fallback avec mot-clé plus simple
                simple = keywords.split()[0]
                thumb_urls = search_wikimedia(simple, limit=5)

            if not thumb_urls:
                failed += 1
                print(f"  [FAIL] {product.sku:12s} — aucune image pour '{keywords}'")
                continue

            # 2. Télécharger la première image qui marche
            img_data = None
            for turl in thumb_urls:
                img_data = download_image(turl)
                if img_data:
                    break
                time.sleep(0.3)

            if not img_data:
                failed += 1
                print(f"  [FAIL] {product.sku:12s} — téléchargement échoué")
                continue

            # 3. Déduplication sha256
            sha = hashlib.sha256(img_data).hexdigest()
            if sha in used_sha256 and len(thumb_urls) > 1:
                for turl in thumb_urls[1:]:
                    alt_data = download_image(turl)
                    if alt_data:
                        alt_sha = hashlib.sha256(alt_data).hexdigest()
                        if alt_sha not in used_sha256:
                            img_data = alt_data
                            sha = alt_sha
                            break
                    time.sleep(0.3)

            # 4. Valider et stocker
            try:
                info = image_svc.validate_and_store(img_data, f"product_{product.sku}.jpg")
            except Exception as exc:
                if "sha256" in str(exc).lower() or "unique" in str(exc).lower():
                    used_sha256.add(sha)
                    failed += 1
                    print(f"  [FAIL] {product.sku:12s} — doublon sha256")
                    continue
                failed += 1
                print(f"  [FAIL] {product.sku:12s} — {exc}")
                continue

            used_sha256.add(info.sha256)

            # 5. Mettre à jour la base
            if primary:
                if primary.embedding:
                    db.session.delete(primary.embedding)
                    db.session.flush()
                primary.path = info.path
                primary.thumbnail_path = info.thumbnail_path
                primary.width = info.width
                primary.height = info.height
                primary.bytes = info.size_bytes
                primary.mime = info.mime
                primary.sha256 = info.sha256
            else:
                db.session.add(ProductImage(
                    product_id=product.id, path=info.path,
                    thumbnail_path=info.thumbnail_path, width=info.width,
                    height=info.height, bytes=info.size_bytes,
                    mime=info.mime, sha256=info.sha256, is_primary=True,
                ))

            db.session.commit()
            updated += 1
            cat = product.category.name[:18] if product.category else "?"
            print(f"  [OK]  {product.sku:12s}  {cat:18s}  ← {keywords}  ({info.width}x{info.height})")
            time.sleep(0.8)

        print(f"\nImages : {updated} mises à jour, {failed} échecs.")

        if updated > 0:
            print("\nReconstruction de l'index CBIR…")
            from app.services.ingest_service import IngestService
            from app.services.search_service import SearchService
            SearchService.reset_instance()
            svc = SearchService.get_instance(app.config)
            ingest = IngestService(extractor=svc.extractor, media_root=app.config["MEDIA_ROOT"])
            result = ingest.reindex(scope="all", force=True)
            print(f"  Embeddings : {result['processed']} calculés ({result['took_ms']:.0f} ms)")
            ids, matrix = ingest.build_index_from_db()
            if len(ids) > 0:
                svc.index.build(ids, matrix)
                svc.index.save()
                print(f"  Index : {len(ids)} vecteurs {svc.extractor.embedding_dim}d | {svc.index.backend}")


if __name__ == "__main__":
    run()
