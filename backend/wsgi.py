"""
VisionCart — Point d'entrée WSGI.
Usage :
  flask --app wsgi run          (développement)
  waitress-serve --call wsgi:create_app  (production Windows)
  gunicorn wsgi:app              (production Linux)
"""

import os

from app import create_app

app = create_app(os.environ.get("APP_ENV", "development"))


def create_app_factory():
    """Fabrique pour waitress."""
    return app


if __name__ == "__main__":
    app.run(
        host=os.environ.get("APP_HOST", "0.0.0.0"),
        port=int(os.environ.get("APP_PORT", 5000)),
        debug=app.debug,
    )
