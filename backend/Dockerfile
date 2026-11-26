FROM python:3.11-slim

WORKDIR /app

# Dépendances système
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Dépendances Python (core)
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Dépendances ML (optionnel — décommenter si torch disponible dans l'image)
# COPY requirements-ml.txt ./
# RUN pip install --no-cache-dir -r requirements-ml.txt

# Code applicatif
COPY . .

# Répertoires de données
RUN mkdir -p data/media/products data/index var/models

# Variables d'environnement par défaut
ENV APP_ENV=production \
    APP_HOST=0.0.0.0 \
    APP_PORT=5000 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

EXPOSE 5000

# Commande de démarrage (Waitress)
CMD ["python", "-m", "waitress", "--host=0.0.0.0", "--port=5000", "wsgi:app"]
