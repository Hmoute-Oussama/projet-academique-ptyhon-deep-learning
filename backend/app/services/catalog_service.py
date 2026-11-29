"""
VisionCart — Service catalogue (CRUD produits, catégories, marques).
"""

from __future__ import annotations

import datetime
import re

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import joinedload

from ..errors import ConflictError, NotFoundError, ValidationError
from ..extensions import db
from ..models import Brand, Category, ImageEmbedding, Product, ProductImage


def _slugify(text: str) -> str:
    """Transforme un texte en slug URL-safe."""
    slug = text.lower().strip()
    slug = re.sub(r"[^\w\s-]", "", slug)
    slug = re.sub(r"[\s_-]+", "-", slug)
    return slug.strip("-")


def _build_product_url(request_host: str, path: str, url_prefix: str) -> str:
    return f"{request_host}{url_prefix}/{path}"


class CatalogService:

    # ------------------------------------------------------------------ #
    # Catégories                                                           #
    # ------------------------------------------------------------------ #

    @staticmethod
    def list_categories() -> list[dict]:
        cats = db.session.execute(
            select(Category).order_by(Category.position, Category.name)
        ).scalars().all()
        result = []
        for cat in cats:
            count = db.session.execute(
                select(func.count(Product.id)).where(
                    Product.category_id == cat.id, Product.is_active == True  # noqa: E712
                )
            ).scalar_one()
            result.append({
                "id": cat.id,
                "slug": cat.slug,
                "name": cat.name,
                "description": cat.description,
                "product_count": count,
            })
        return result

    @staticmethod
    def list_brands() -> list[dict]:
        brands = db.session.execute(
            select(Brand).order_by(Brand.name)
        ).scalars().all()
        result = []
        for brand in brands:
            count = db.session.execute(
                select(func.count(Product.id)).where(
                    Product.brand_id == brand.id, Product.is_active == True  # noqa: E712
                )
            ).scalar_one()
            result.append({
                "id": brand.id,
                "slug": brand.slug,
                "name": brand.name,
                "product_count": count,
            })
        return result

    # ------------------------------------------------------------------ #
    # Produits                                                             #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _base_query(include_inactive: bool = False):
        q = (
            select(Product)
            .options(
                joinedload(Product.category),
                joinedload(Product.brand),
                joinedload(Product.images),
            )
        )
        if not include_inactive:
            q = q.where(Product.is_active == True)  # noqa: E712
        return q

    @staticmethod
    def get_product_by_slug(slug: str) -> Product:
        product = db.session.execute(
            CatalogService._base_query(include_inactive=True).where(Product.slug == slug)
        ).unique().scalar_one_or_none()
        if not product:
            raise NotFoundError(f"Produit introuvable : {slug!r}")
        return product

    @staticmethod
    def get_product_by_id(product_id: int) -> Product:
        product = db.session.execute(
            CatalogService._base_query(include_inactive=True).where(Product.id == product_id)
        ).unique().scalar_one_or_none()
        if not product:
            raise NotFoundError(f"Produit introuvable : id={product_id}")
        return product

    @staticmethod
    def list_products(
        page: int = 1,
        per_page: int = 24,
        q: str | None = None,
        categories: list[str] | None = None,
        brands: list[str] | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
        in_stock: bool | None = None,
        sort: str = "relevance",
        include_inactive: bool = False,
        is_active: bool | None = None,
    ) -> dict:
        per_page = max(1, min(60, per_page))
        page = max(1, page)

        base = CatalogService._base_query(include_inactive)
        if is_active is not None:
            base = base.where(Product.is_active == is_active)

        # Filtres
        if q:
            pattern = f"%{q}%"
            base = base.outerjoin(Product.category).outerjoin(Product.brand).where(
                or_(
                    Product.name.ilike(pattern),
                    Product.description.ilike(pattern),
                    Category.name.ilike(pattern),
                    Brand.name.ilike(pattern),
                )
            )
        if categories:
            base = base.join(Product.category).where(Category.slug.in_(categories))
        if brands:
            base = base.join(Product.brand).where(Brand.slug.in_(brands))
        if min_price is not None:
            base = base.where(Product.price >= min_price)
        if max_price is not None:
            base = base.where(Product.price <= max_price)
        if in_stock:
            base = base.where(Product.stock > 0)

        # Tri
        order = {
            "price_asc": Product.price.asc(),
            "price_desc": Product.price.desc(),
            "newest": Product.created_at.desc(),
            "rating": Product.rating.desc().nulls_last(),
        }.get(sort, Product.id.asc())
        base = base.order_by(order)

        # Pagination
        total = db.session.execute(
            select(func.count()).select_from(base.subquery())
        ).scalar_one()
        products = db.session.execute(
            base.offset((page - 1) * per_page).limit(per_page)
        ).unique().scalars().all()

        pages = max(1, (total + per_page - 1) // per_page)

        # Facettes
        facets = CatalogService._build_facets(include_inactive, is_active)

        return {
            "products": products,
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": pages,
            "has_next": page < pages,
            "has_prev": page > 1,
            "facets": facets,
        }

    @staticmethod
    def _build_facets(include_inactive: bool = False, is_active: bool | None = None) -> dict:
        from sqlalchemy import func

        if is_active is not None:
            active_filter = Product.is_active == is_active
        else:
            active_filter = True if include_inactive else Product.is_active == True  # noqa: E712

        cat_counts = db.session.execute(
            select(Category.slug, Category.name, func.count(Product.id))
            .join(Product, Product.category_id == Category.id)
            .where(active_filter)
            .group_by(Category.slug, Category.name)
            .order_by(func.count(Product.id).desc())
        ).all()

        brand_counts = db.session.execute(
            select(Brand.slug, Brand.name, func.count(Product.id))
            .join(Product, Product.brand_id == Brand.id)
            .where(active_filter)
            .group_by(Brand.slug, Brand.name)
            .order_by(func.count(Product.id).desc())
        ).all()

        price_range = db.session.execute(
            select(func.min(Product.price), func.max(Product.price))
            .where(active_filter)
        ).one()

        return {
            "categories": [{"slug": r[0], "name": r[1], "count": r[2]} for r in cat_counts],
            "brands": [{"slug": r[0], "name": r[1], "count": r[2]} for r in brand_counts],
            "price": {"min": float(price_range[0] or 0), "max": float(price_range[1] or 0)},
        }

    @staticmethod
    def get_suggestions(limit: int = 12, exclude_category: str | None = None) -> list[Product]:
        from sqlalchemy.sql.expression import func as rand_func

        q = select(Product).options(
            joinedload(Product.category),
            joinedload(Product.brand),
            joinedload(Product.images),
        ).where(Product.is_active == True)  # noqa: E712

        if exclude_category:
            q = q.join(Product.category).where(Category.slug != exclude_category)

        # Tri pseudo-aléatoire
        products = db.session.execute(
            q.order_by(rand_func.random()).limit(limit)
        ).unique().scalars().all()
        return list(products)

    # ------------------------------------------------------------------ #
    # CRUD Admin                                                           #
    # ------------------------------------------------------------------ #

    @staticmethod
    def create_product(
        payload: dict,
        image_path: str,
        thumbnail_path: str | None,
        image_width: int,
        image_height: int,
        image_bytes: int,
        image_mime: str,
        image_sha256: str,
    ) -> Product:
        # Vérification unicité
        existing_sku = db.session.execute(
            select(Product).where(Product.sku == payload["sku"])
        ).scalar_one_or_none()
        if existing_sku:
            raise ConflictError(f"Le SKU {payload['sku']!r} est déjà utilisé.")

        slug = _slugify(payload.get("slug") or payload["name"])
        existing_slug = db.session.execute(
            select(Product).where(Product.slug == slug)
        ).scalar_one_or_none()
        if existing_slug:
            slug = f"{slug}-{payload['sku'].lower()}"

        # Catégorie
        category = db.session.execute(
            select(Category).where(Category.slug == payload["category_slug"])
        ).scalar_one_or_none()
        if not category:
            raise ValidationError(f"Catégorie introuvable : {payload['category_slug']!r}")

        # Marque (optionnelle)
        brand = None
        if payload.get("brand_slug"):
            brand = db.session.execute(
                select(Brand).where(Brand.slug == payload["brand_slug"])
            ).scalar_one_or_none()
            if not brand:
                raise ValidationError(f"Marque introuvable : {payload['brand_slug']!r}")

        product = Product(
            sku=payload["sku"],
            slug=slug,
            name=payload["name"],
            description=payload.get("description", ""),
            price=payload["price"],
            currency=payload.get("currency", "EUR"),
            stock=payload.get("stock", 0),
            rating=payload.get("rating"),
            is_active=payload.get("is_active", True),
            category=category,
            brand=brand,
        )
        db.session.add(product)
        db.session.flush()  # pour obtenir product.id

        duplicate_hash = db.session.execute(
            select(ProductImage.id).where(ProductImage.sha256 == image_sha256).limit(1)
        ).scalar_one_or_none()
        image = ProductImage(
            product_id=product.id,
            path=image_path,
            thumbnail_path=thumbnail_path,
            width=image_width,
            height=image_height,
            bytes=image_bytes,
            mime=image_mime,
            sha256=None if duplicate_hash is not None else image_sha256,
            is_primary=True,
        )
        db.session.add(image)
        db.session.commit()
        db.session.refresh(product)
        return product

    @staticmethod
    def update_product(product_id: int, payload: dict, commit: bool = True) -> Product:
        product = CatalogService.get_product_by_id(product_id)

        if "sku" in payload and payload["sku"] != product.sku:
            existing = db.session.execute(
                select(Product).where(Product.sku == payload["sku"])
            ).scalar_one_or_none()
            if existing:
                raise ConflictError(f"Le SKU {payload['sku']!r} est déjà utilisé.")
            product.sku = payload["sku"]

        if "name" in payload:
            product.name = payload["name"]
        if "description" in payload:
            product.description = payload["description"]
        if "price" in payload:
            product.price = payload["price"]
        if "currency" in payload:
            product.currency = payload["currency"]
        if "stock" in payload:
            product.stock = payload["stock"]
        if "rating" in payload:
            product.rating = payload["rating"]
        if "is_active" in payload:
            product.is_active = payload["is_active"]

        if "category_slug" in payload:
            cat = db.session.execute(
                select(Category).where(Category.slug == payload["category_slug"])
            ).scalar_one_or_none()
            if not cat:
                raise ValidationError(f"Catégorie introuvable : {payload['category_slug']!r}")
            product.category = cat

        if "brand_slug" in payload:
            if payload["brand_slug"]:
                brand = db.session.execute(
                    select(Brand).where(Brand.slug == payload["brand_slug"])
                ).scalar_one_or_none()
                if not brand:
                    raise ValidationError(f"Marque introuvable : {payload['brand_slug']!r}")
                product.brand = brand
            else:
                product.brand = None

        product.updated_at = datetime.datetime.utcnow()
        if commit:
            db.session.commit()
            db.session.refresh(product)
        else:
            db.session.flush()
        return product

    @staticmethod
    def delete_product(product_id: int) -> None:
        product = db.session.execute(
            select(Product).where(Product.id == product_id)
        ).scalar_one_or_none()
        if not product:
            raise NotFoundError(f"Produit introuvable : id={product_id}")
        db.session.delete(product)
        db.session.commit()

    # ------------------------------------------------------------------ #
    # Stats admin                                                          #
    # ------------------------------------------------------------------ #

    @staticmethod
    def get_counts() -> dict:
        missing_embeddings = db.session.execute(
            select(func.count(Product.id))
            .select_from(Product)
            .outerjoin(
                ProductImage,
                and_(
                    ProductImage.product_id == Product.id,
                    ProductImage.is_primary.is_(True),
                ),
            )
            .outerjoin(ImageEmbedding, ImageEmbedding.product_image_id == ProductImage.id)
            .where(Product.is_active.is_(True), ImageEmbedding.id.is_(None))
        ).scalar_one()
        return {
            "products": db.session.execute(select(func.count(Product.id))).scalar_one(),
            "active_products": db.session.execute(
                select(func.count(Product.id)).where(Product.is_active == True)  # noqa: E712
            ).scalar_one(),
            "categories": db.session.execute(select(func.count(Category.id))).scalar_one(),
            "brands": db.session.execute(select(func.count(Brand.id))).scalar_one(),
            "images": db.session.execute(select(func.count(ProductImage.id))).scalar_one(),
            "embeddings": db.session.execute(
                select(func.count(ImageEmbedding.id))
            ).scalar_one(),
            "missing_embeddings": missing_embeddings,
        }
