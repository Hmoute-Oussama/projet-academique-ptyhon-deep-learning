"""
VisionCart — Commandes Flask CLI.
"""

from __future__ import annotations

import click
from flask import Flask


def register_cli(app: Flask) -> None:

    @app.cli.command("seed-admin")
    @click.option("--email", default=None, help="Email administrateur")
    @click.option("--password", default=None, help="Mot de passe")
    @click.option("--name", default="Administrateur", help="Nom complet")
    def seed_admin(email, password, name):
        """Crée le compte administrateur initial."""
        from werkzeug.security import generate_password_hash
        from sqlalchemy import select
        from .extensions import db
        from .models import AdminUser

        email = email or app.config.get("ADMIN_EMAIL", "admin@visioncart.local")
        password = password or app.config.get("ADMIN_PASSWORD", "Admin123!")

        existing = db.session.execute(
            select(AdminUser).where(AdminUser.email == email)
        ).scalar_one_or_none()

        if existing:
            click.echo(f"L'administrateur {email!r} existe déjà.")
            return

        user = AdminUser(
            email=email,
            password_hash=generate_password_hash(password),
            full_name=name,
            is_active=True,
        )
        db.session.add(user)
        db.session.commit()
        click.echo(f"Administrateur créé : {email}")

    @app.cli.command("build-index")
    @click.option("--scope", default="all", help="all | missing | stale")
    @click.option("--force", is_flag=True, default=False)
    def build_index(scope, force):
        """Calcule les embeddings et construit l'index vectoriel."""
        from .services.ingest_service import IngestService
        from .services.search_service import SearchService

        svc = SearchService.get_instance(app.config)
        ingest = IngestService(
            extractor=svc.extractor,
            media_root=app.config.get("MEDIA_ROOT", "./data/media"),
        )
        click.echo(f"Ré-indexation (scope={scope!r}, force={force})…")
        result = ingest.reindex(scope=scope, force=force)
        click.echo(
            f"Traités : {result['processed']}, "
            f"ignorés : {result['skipped']}, "
            f"échecs : {result['failed']}, "
            f"durée : {result['took_ms']:.1f} ms"
        )

        image_ids, matrix = ingest.build_index_from_db()
        if len(image_ids) > 0:
            svc.index.build(image_ids, matrix)
            svc.index.save()
            click.echo(f"Index construit : {len(image_ids)} vecteurs, backend={svc.index.backend}")
        else:
            click.echo("Aucun vecteur en base — index vide.")

    @app.cli.command("check-db")
    def check_db():
        """Vérifie la connexion à la base de données."""
        from .extensions import db

        try:
            db.session.execute(db.text("SELECT 1"))
            click.echo("Connexion à la base de données : OK")
        except Exception as exc:
            click.echo(f"Erreur de connexion : {exc}", err=True)

    @app.cli.command("create-tables")
    def create_tables():
        """Crée toutes les tables (utile sans Alembic en développement)."""
        from .extensions import db

        db.create_all()
        click.echo("Tables créées.")
