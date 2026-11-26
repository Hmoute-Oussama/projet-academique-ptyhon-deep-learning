"""
VisionCart — Script de population du catalogue.
Usage : flask --app wsgi seed-catalog  (ou python scripts/seed_catalog.py)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

# Ajout du répertoire parent (backend/) au path
sys.path.insert(0, str(Path(__file__).parent.parent))

CATALOG_DATA = [
    # Électronique
    {"sku": "ELEC-001", "name": "Appareil photo Canon EOS R50", "description": "Appareil photo hybride 24,2 MP, vidéo 4K, WiFi intégré.", "price": 849.99, "currency": "EUR", "stock": 15, "rating": 4.5, "category_slug": "electronique", "brand_slug": "canon", "is_active": True},
    {"sku": "ELEC-002", "name": "Sony WH-1000XM5 Casque sans fil", "description": "Casque Bluetooth à réduction de bruit, 30h d'autonomie.", "price": 329.99, "currency": "EUR", "stock": 23, "rating": 4.8, "category_slug": "electronique", "brand_slug": "sony", "is_active": True},
    {"sku": "ELEC-003", "name": "Samsung Galaxy S24 Ultra", "description": "Smartphone 6,8'' AMOLED, 200 MP, stylet S Pen.", "price": 1299.00, "currency": "EUR", "stock": 8, "rating": 4.7, "category_slug": "electronique", "brand_slug": "samsung", "is_active": True},
    {"sku": "ELEC-004", "name": "Apple MacBook Air M3", "description": "Ordinateur portable 15'', puce M3, 16 Go RAM, 512 Go SSD.", "price": 1699.00, "currency": "EUR", "stock": 5, "rating": 4.9, "category_slug": "electronique", "brand_slug": "apple", "is_active": True},
    {"sku": "ELEC-005", "name": "LG OLED C4 55''", "description": "Téléviseur OLED 4K, 120 Hz, HDR Dolby Vision.", "price": 1299.00, "currency": "EUR", "stock": 3, "rating": 4.6, "category_slug": "electronique", "brand_slug": "lg", "is_active": True},
    {"sku": "ELEC-006", "name": "Bose SoundLink Flex", "description": "Enceinte Bluetooth portable, résistante à l'eau IP67.", "price": 149.95, "currency": "EUR", "stock": 30, "rating": 4.4, "category_slug": "electronique", "brand_slug": "bose", "is_active": True},
    {"sku": "ELEC-007", "name": "GoPro Hero 12 Black", "description": "Caméra d'action 5,3K, stabilisation HyperSmooth 6.0.", "price": 399.99, "currency": "EUR", "stock": 12, "rating": 4.5, "category_slug": "electronique", "brand_slug": "gopro", "is_active": True},
    {"sku": "ELEC-008", "name": "iPad Pro M4 11''", "description": "Tablette Apple avec écran Ultra Retina XDR, puce M4.", "price": 1219.00, "currency": "EUR", "stock": 7, "rating": 4.8, "category_slug": "electronique", "brand_slug": "apple", "is_active": True},
    # Vêtements
    {"sku": "VEST-001", "name": "Nike Air Max 270 Blanches", "description": "Chaussures de running avec amorti Air Max, coloris blanc.", "price": 149.99, "currency": "EUR", "stock": 45, "rating": 4.3, "category_slug": "vetements", "brand_slug": "nike", "is_active": True},
    {"sku": "VEST-002", "name": "Adidas Ultraboost 24", "description": "Chaussures de course Primeknit+, semelle Boost.", "price": 189.95, "currency": "EUR", "stock": 20, "rating": 4.5, "category_slug": "vetements", "brand_slug": "adidas", "is_active": True},
    {"sku": "VEST-003", "name": "Levi's 501 Jean Slim", "description": "Jean coupe slim, denim stretch, coupe moderne.", "price": 79.99, "currency": "EUR", "stock": 60, "rating": 4.2, "category_slug": "vetements", "brand_slug": "levis", "is_active": True},
    {"sku": "VEST-004", "name": "The North Face Doudoune Nuptse", "description": "Doudoune 700-fill-power, coupe décontractée, chaud.", "price": 269.00, "currency": "EUR", "stock": 18, "rating": 4.6, "category_slug": "vetements", "brand_slug": "northface", "is_active": True},
    {"sku": "VEST-005", "name": "Uniqlo Pull Cachemire V", "description": "Pull col V en cachemire premium, coloris naturels.", "price": 69.90, "currency": "EUR", "stock": 35, "rating": 4.4, "category_slug": "vetements", "brand_slug": "uniqlo", "is_active": True},
    {"sku": "VEST-006", "name": "Lululemon Legging Align", "description": "Legging yoga ultra-doux Nulu, 25 pouces.", "price": 98.00, "currency": "EUR", "stock": 25, "rating": 4.7, "category_slug": "vetements", "brand_slug": "lululemon", "is_active": True},
    {"sku": "VEST-007", "name": "Patagonia Veste Fleece R2", "description": "Veste polaire Regulator Fleece, coupe décontractée.", "price": 219.00, "currency": "EUR", "stock": 10, "rating": 4.5, "category_slug": "vetements", "brand_slug": "patagonia", "is_active": True},
    {"sku": "VEST-008", "name": "New Balance 990v6 Gris", "description": "Sneaker USA premium, semelle ENCAP, coloris gris.", "price": 189.99, "currency": "EUR", "stock": 15, "rating": 4.6, "category_slug": "vetements", "brand_slug": "newbalance", "is_active": True},
    # Maison
    {"sku": "MAIS-001", "name": "Dyson V15 Detect Aspirateur", "description": "Aspirateur sans fil laser, 60 min d'autonomie.", "price": 699.00, "currency": "EUR", "stock": 9, "rating": 4.7, "category_slug": "maison", "brand_slug": "dyson", "is_active": True},
    {"sku": "MAIS-002", "name": "Nespresso Vertuo Next", "description": "Machine à café à capsules, 5 tailles de tasses.", "price": 149.00, "currency": "EUR", "stock": 20, "rating": 4.4, "category_slug": "maison", "brand_slug": "nespresso", "is_active": True},
    {"sku": "MAIS-003", "name": "Instant Pot Duo 7-en-1", "description": "Autocuiseur électrique multifonction 6L.", "price": 89.99, "currency": "EUR", "stock": 25, "rating": 4.5, "category_slug": "maison", "brand_slug": "instantpot", "is_active": True},
    {"sku": "MAIS-004", "name": "KitchenAid Artisan 4,8L Rouge", "description": "Robot pâtissier 325W, coloris rouge empire.", "price": 549.00, "currency": "EUR", "stock": 6, "rating": 4.8, "category_slug": "maison", "brand_slug": "kitchenaid", "is_active": True},
    {"sku": "MAIS-005", "name": "Philips Hue Starter Kit", "description": "Kit 3 ampoules LED connectées + pont Hue.", "price": 79.99, "currency": "EUR", "stock": 15, "rating": 4.3, "category_slug": "maison", "brand_slug": "philips", "is_active": True},
    {"sku": "MAIS-006", "name": "iRobot Roomba j7+", "description": "Robot aspirateur avec station de vidage automatique.", "price": 799.00, "currency": "EUR", "stock": 4, "rating": 4.6, "category_slug": "maison", "brand_slug": "irobot", "is_active": True},
    {"sku": "MAIS-007", "name": "Vitamix 5200 Blender", "description": "Blender professionnel 2L, 1380W, lames en acier inox.", "price": 499.00, "currency": "EUR", "stock": 8, "rating": 4.7, "category_slug": "maison", "brand_slug": "vitamix", "is_active": True},
    {"sku": "MAIS-008", "name": "Dyson Pure Cool TP09", "description": "Purificateur/ventilateur connecté, filtre HEPA.", "price": 549.00, "currency": "EUR", "stock": 7, "rating": 4.5, "category_slug": "maison", "brand_slug": "dyson", "is_active": True},
    # Sport
    {"sku": "SPRT-001", "name": "Vélo de route Trek Domane AL 2", "description": "Vélo endurance aluminium, Shimano Claris 2x8.", "price": 999.99, "currency": "EUR", "stock": 3, "rating": 4.4, "category_slug": "sport", "brand_slug": "trek", "is_active": True},
    {"sku": "SPRT-002", "name": "Raquette de Tennis Wilson Pro Staff", "description": "Raquette 97 sq in, 315g, pour joueurs avancés.", "price": 229.99, "currency": "EUR", "stock": 12, "rating": 4.6, "category_slug": "sport", "brand_slug": "wilson", "is_active": True},
    {"sku": "SPRT-003", "name": "Tapis de Yoga Lululemon 5mm", "description": "Tapis yoga antidérapant en caoutchouc naturel.", "price": 68.00, "currency": "EUR", "stock": 40, "rating": 4.5, "category_slug": "sport", "brand_slug": "lululemon", "is_active": True},
    {"sku": "SPRT-004", "name": "Haltères Réglables Bowflex 552", "description": "Paire d'haltères réglables de 2 à 24 kg.", "price": 329.00, "currency": "EUR", "stock": 5, "rating": 4.7, "category_slug": "sport", "brand_slug": "bowflex", "is_active": True},
    {"sku": "SPRT-005", "name": "Garmin Forerunner 965", "description": "Montre GPS running AMOLED, suivi multi-sport.", "price": 599.99, "currency": "EUR", "stock": 10, "rating": 4.8, "category_slug": "sport", "brand_slug": "garmin", "is_active": True},
    {"sku": "SPRT-006", "name": "Kayak Gonflable Intex Explorer K2", "description": "Kayak 2 places, pompe et pagaies incluses.", "price": 139.99, "currency": "EUR", "stock": 8, "rating": 4.1, "category_slug": "sport", "brand_slug": "intex", "is_active": True},
    {"sku": "SPRT-007", "name": "Planche de Surf Shortboard 6'0''", "description": "Planche shortboard en mousse EPS, débutants.", "price": 349.00, "currency": "EUR", "stock": 4, "rating": 4.3, "category_slug": "sport", "brand_slug": "generic", "is_active": True},
    {"sku": "SPRT-008", "name": "Polar Vantage V3 Montre GPS", "description": "Montre multisport AMOLED, ECG, autonomie 140h.", "price": 499.00, "currency": "EUR", "stock": 6, "rating": 4.6, "category_slug": "sport", "brand_slug": "polar", "is_active": True},
    # Livres
    {"sku": "BOOK-001", "name": "Atomic Habits — James Clear", "description": "Comment adopter de bonnes habitudes et se débarrasser des mauvaises.", "price": 18.99, "currency": "EUR", "stock": 50, "rating": 4.8, "category_slug": "livres", "brand_slug": None, "is_active": True},
    {"sku": "BOOK-002", "name": "Deep Work — Cal Newport", "description": "Les règles du succès dans une économie de distraction.", "price": 16.99, "currency": "EUR", "stock": 40, "rating": 4.6, "category_slug": "livres", "brand_slug": None, "is_active": True},
    {"sku": "BOOK-003", "name": "Le Seigneur des Anneaux", "description": "Trilogie de J.R.R. Tolkien, édition collector reliée.", "price": 54.90, "currency": "EUR", "stock": 15, "rating": 4.9, "category_slug": "livres", "brand_slug": None, "is_active": True},
    {"sku": "BOOK-004", "name": "Python Crash Course — Eric Matthes", "description": "Apprentissage pratique de Python pour débutants.", "price": 34.99, "currency": "EUR", "stock": 25, "rating": 4.7, "category_slug": "livres", "brand_slug": None, "is_active": True},
    {"sku": "BOOK-005", "name": "The Design of Everyday Things", "description": "Don Norman — Les principes du bon design.", "price": 21.99, "currency": "EUR", "stock": 20, "rating": 4.5, "category_slug": "livres", "brand_slug": None, "is_active": True},
    {"sku": "BOOK-006", "name": "Sapiens — Yuval Noah Harari", "description": "Une brève histoire de l'humanité.", "price": 14.99, "currency": "EUR", "stock": 60, "rating": 4.7, "category_slug": "livres", "brand_slug": None, "is_active": True},
    {"sku": "BOOK-007", "name": "Le Petit Prince — Antoine de Saint-Exupéry", "description": "Édition illustrée collector.", "price": 12.90, "currency": "EUR", "stock": 80, "rating": 4.9, "category_slug": "livres", "brand_slug": None, "is_active": True},
    {"sku": "BOOK-008", "name": "Clean Code — Robert C. Martin", "description": "Manuel du code agile pour développeurs.", "price": 44.99, "currency": "EUR", "stock": 18, "rating": 4.6, "category_slug": "livres", "brand_slug": None, "is_active": True},
    # Beauté
    {"sku": "BEAU-001", "name": "La Mer Crème de la Mer 60ml", "description": "Crème hydratante luxueuse aux cellules marines.", "price": 199.00, "currency": "EUR", "stock": 10, "rating": 4.5, "category_slug": "beaute", "brand_slug": "lamer", "is_active": True},
    {"sku": "BEAU-002", "name": "Dyson Airwrap Complete", "description": "Styler multifonction cheveux, sans chaleur extrême.", "price": 499.99, "currency": "EUR", "stock": 8, "rating": 4.6, "category_slug": "beaute", "brand_slug": "dyson", "is_active": True},
    {"sku": "BEAU-003", "name": "Charlotte Tilbury Pillow Talk", "description": "Rouge à lèvres satiné teinte rose poudré iconique.", "price": 36.00, "currency": "EUR", "stock": 25, "rating": 4.7, "category_slug": "beaute", "brand_slug": "charlottetilbury", "is_active": True},
    {"sku": "BEAU-004", "name": "CeraVe Crème Hydratante 340g", "description": "Crème visage et corps aux céramides essentielles.", "price": 14.99, "currency": "EUR", "stock": 70, "rating": 4.8, "category_slug": "beaute", "brand_slug": "cerave", "is_active": True},
    {"sku": "BEAU-005", "name": "Olaplex No.3 Hair Perfector", "description": "Traitement réparateur pour cheveux abîmés.", "price": 28.00, "currency": "EUR", "stock": 35, "rating": 4.6, "category_slug": "beaute", "brand_slug": "olaplex", "is_active": True},
    {"sku": "BEAU-006", "name": "NARS Natural Radiant Foundation", "description": "Fond de teint longue durée, 45 teintes disponibles.", "price": 46.00, "currency": "EUR", "stock": 20, "rating": 4.4, "category_slug": "beaute", "brand_slug": "nars", "is_active": True},
    {"sku": "BEAU-007", "name": "The Ordinary Niacinamide 10%", "description": "Sérum pores dilatés et brillance, 30ml.", "price": 5.70, "currency": "EUR", "stock": 100, "rating": 4.5, "category_slug": "beaute", "brand_slug": "theordinary", "is_active": True},
    {"sku": "BEAU-008", "name": "Clinique Take The Day Off Balm", "description": "Baume démaquillant pour maquillage résistant à l'eau.", "price": 32.00, "currency": "EUR", "stock": 30, "rating": 4.7, "category_slug": "beaute", "brand_slug": "clinique", "is_active": True},
]

CATEGORIES = [
    {"slug": "electronique", "name": "Électronique", "description": "Appareils et gadgets électroniques", "position": 1},
    {"slug": "vetements", "name": "Vêtements & Chaussures", "description": "Mode et accessoires", "position": 2},
    {"slug": "maison", "name": "Maison & Cuisine", "description": "Équipement maison et cuisine", "position": 3},
    {"slug": "sport", "name": "Sport & Plein air", "description": "Équipement sportif et outdoor", "position": 4},
    {"slug": "livres", "name": "Livres", "description": "Romans, essais et manuels", "position": 5},
    {"slug": "beaute", "name": "Beauté & Soins", "description": "Cosmétiques et soins personnels", "position": 6},
]

BRANDS = [
    "apple", "samsung", "sony", "canon", "lg", "bose", "gopro",
    "nike", "adidas", "levis", "northface", "uniqlo", "lululemon", "patagonia", "newbalance",
    "dyson", "nespresso", "instantpot", "kitchenaid", "philips", "irobot", "vitamix",
    "trek", "wilson", "bowflex", "garmin", "intex", "polar",
    "lamer", "charlottetilbury", "cerave", "olaplex", "nars", "theordinary", "clinique",
    "generic",
]

BRAND_NAMES = {
    "apple": "Apple", "samsung": "Samsung", "sony": "Sony", "canon": "Canon",
    "lg": "LG", "bose": "Bose", "gopro": "GoPro",
    "nike": "Nike", "adidas": "Adidas", "levis": "Levi's",
    "northface": "The North Face", "uniqlo": "Uniqlo",
    "lululemon": "Lululemon", "patagonia": "Patagonia", "newbalance": "New Balance",
    "dyson": "Dyson", "nespresso": "Nespresso", "instantpot": "Instant Pot",
    "kitchenaid": "KitchenAid", "philips": "Philips", "irobot": "iRobot", "vitamix": "Vitamix",
    "trek": "Trek", "wilson": "Wilson", "bowflex": "Bowflex",
    "garmin": "Garmin", "intex": "Intex", "polar": "Polar",
    "lamer": "La Mer", "charlottetilbury": "Charlotte Tilbury",
    "cerave": "CeraVe", "olaplex": "Olaplex", "nars": "NARS",
    "theordinary": "The Ordinary", "clinique": "Clinique",
    "generic": "Générique",
}


def run():
    import os
    sys.path.insert(0, str(Path(__file__).parent.parent))
    os.chdir(Path(__file__).parent.parent)

    from app import create_app
    from app.extensions import db
    from app.models import Brand, Category, Product, ProductImage

    app = create_app()
    with app.app_context():
        db.create_all()

        # Catégories
        from sqlalchemy import select
        for cat_data in CATEGORIES:
            existing = db.session.execute(
                select(Category).where(Category.slug == cat_data["slug"])
            ).scalar_one_or_none()
            if not existing:
                db.session.add(Category(**cat_data))
        db.session.commit()
        print(f"  {len(CATEGORIES)} catégories insérées.")

        # Marques
        for slug in BRANDS:
            existing = db.session.execute(
                select(Brand).where(Brand.slug == slug)
            ).scalar_one_or_none()
            if not existing:
                db.session.add(Brand(slug=slug, name=BRAND_NAMES.get(slug, slug.title())))
        db.session.commit()
        print(f"  {len(BRANDS)} marques insérées.")

        # Produits avec images placeholder
        placeholder_path = "products/placeholder.jpg"
        created = 0
        for item in CATALOG_DATA:
            existing = db.session.execute(
                select(Product).where(Product.sku == item["sku"])
            ).scalar_one_or_none()
            if existing:
                continue

            import re
            slug = re.sub(r"[^\w\s-]", "", item["name"].lower()).strip()
            slug = re.sub(r"[\s_-]+", "-", slug).strip("-")

            cat = db.session.execute(
                select(Category).where(Category.slug == item["category_slug"])
            ).scalar_one_or_none()

            brand = None
            if item.get("brand_slug"):
                brand = db.session.execute(
                    select(Brand).where(Brand.slug == item["brand_slug"])
                ).scalar_one_or_none()

            product = Product(
                sku=item["sku"],
                slug=slug,
                name=item["name"],
                description=item["description"],
                price=item["price"],
                currency=item.get("currency", "EUR"),
                stock=item.get("stock", 0),
                rating=item.get("rating"),
                is_active=item.get("is_active", True),
                category=cat,
                brand=brand,
            )
            db.session.add(product)
            db.session.flush()

            img = ProductImage(
                product_id=product.id,
                path=placeholder_path,
                thumbnail_path=placeholder_path,
                width=512,
                height=512,
                mime="image/jpeg",
                is_primary=True,
            )
            db.session.add(img)
            created += 1

        db.session.commit()
        print(f"  {created} produits insérés.")

        # Compte admin
        from werkzeug.security import generate_password_hash
        from app.models import AdminUser
        admin_email = os.environ.get("ADMIN_EMAIL", "admin@visioncart.local")
        admin_pwd = os.environ.get("ADMIN_PASSWORD", "Admin123!")
        existing_admin = db.session.execute(
            select(AdminUser).where(AdminUser.email == admin_email)
        ).scalar_one_or_none()
        if not existing_admin:
            db.session.add(AdminUser(
                email=admin_email,
                password_hash=generate_password_hash(admin_pwd),
                full_name="Administrateur",
                is_active=True,
            ))
            db.session.commit()
            print(f"  Admin créé : {admin_email}")


if __name__ == "__main__":
    run()
