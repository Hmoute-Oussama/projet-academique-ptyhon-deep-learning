# VisionCart — Application e-commerce avec recherche par image (CBIR)

Application web complète : catalogue e-commerce + moteur de recherche d'articles par image
basé sur des réseaux de neurones convolutifs (CNN).

**Stack** : Flask 3 · SQLAlchemy 2 · Alembic · Pydantic v2 · PyTorch/torchvision (ResNet50 + MobileNetV3) · FAISS + repli NumPy · React 18 + Vite + TypeScript + Tailwind CSS · PostgreSQL (Docker) + SQLite (dev)

---

## Démarrage rapide (développement local, SQLite)

### Prérequis

- Python ≥ 3.10
- Node.js ≥ 20 (pour le front-end)
- pip

### 1 — Back-end

```powershell
# Depuis la racine du projet
cd backend

# Installer les dépendances
pip install -r requirements.txt

# (Optionnel) PyTorch pour ResNet50/MobileNetV3
pip install -r requirements-ml.txt

# Copier et adapter la config
Copy-Item ..\.env.example ..\.env

# Créer les répertoires de données
New-Item -ItemType Directory -Force var, data\media\products, data\index

# Créer les tables SQLite
python -c "
import os; os.environ['DATABASE_URL']='sqlite:///./var/visioncart.db'
from app import create_app; app = create_app('development')
with app.app_context():
    from app.extensions import db; db.create_all()
"

# Peupler le catalogue (48 produits, 6 catégories, 36 marques, 1 admin)
$env:DATABASE_URL = "sqlite:///./var/visioncart.db"
python scripts/seed_catalog.py

# Construire l'index vectoriel (sans PyTorch → extracteur classique)
$env:EXTRACTOR = "classical"
$env:INDEX_BACKEND = "numpy"
flask --app wsgi build-index --scope all

# Lancer le serveur de développement
flask --app wsgi run --port 5000 --debug
```

L'API est disponible sur **http://localhost:5000/api/v1**.

### 2 — Front-end

```powershell
cd frontend
npm install
npm run dev
```

Le front-end est disponible sur **http://localhost:5173**.

---

## Commandes Flask CLI

| Commande | Description |
|---|---|
| `flask --app wsgi create-tables` | Crée les tables (sans Alembic) |
| `flask --app wsgi seed-admin` | Crée le compte administrateur |
| `flask --app wsgi build-index --scope all` | Calcule les embeddings et construit l'index |
| `flask --app wsgi build-index --scope missing` | Indexe uniquement les produits sans embedding |
| `flask --app wsgi check-db` | Vérifie la connexion à la base |

---

## Avec Docker Compose (PostgreSQL)

```bash
# Depuis la racine
docker-compose up --build
```

- API Flask : http://localhost:5000
- Front-end : http://localhost:4173

---

## Architecture

Voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) pour le contrat d'API complet.

### Pipeline CBIR

```
Image requête (upload)
   ├─ 1. Validation (MIME, taille, dimensions)
   ├─ 2. Prétraitement (resize 256 → CenterCrop 224, RGB, normalisation ImageNet)
   ├─ 3. Extraction CNN (ResNet50 → 2048d / MobileNetV3 → 960d / Classique → 512d)
   ├─ 4. Normalisation L2
   ├─ 5. Recherche dans l'index (FAISS IndexFlatIP ou NumPy @)
   ├─ 6. Filtrage (catégorie, min_score)
   ├─ 7. Score hybride optionnel (α·visuel + (1-α)·textuel)
   └─ 8. Classement et renvoi des top_k résultats
```

### Extracteurs disponibles

| `EXTRACTOR` | Dimension | Prérequis |
|---|---|---|
| `resnet50` (défaut) | 2048 | PyTorch + torchvision |
| `mobilenet_v3_large` | 960 | PyTorch + torchvision |
| `classical` | 512 | NumPy + Pillow (aucun torch) |

---

## Endpoints principaux

| Méthode | URL | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Santé de l'application |
| `GET` | `/api/v1/meta` | Config publique du moteur |
| `GET` | `/api/v1/categories` | Liste des catégories |
| `GET` | `/api/v1/products` | Catalogue paginé + facettes |
| `GET` | `/api/v1/products/suggestions` | Suggestions aléatoires |
| `GET` | `/api/v1/products/{slug}` | Fiche produit + galerie + liés |
| `POST` | `/api/v1/search/image` | **Recherche CBIR** (multipart) |
| `POST` | `/api/v1/search/text` | Recherche textuelle |
| `POST` | `/api/v1/admin/auth/login` | Connexion admin JWT |
| `GET` | `/api/v1/admin/stats` | Statistiques (JWT requis) |
| `POST` | `/api/v1/admin/reindex` | Ré-indexation globale (JWT requis) |

---

## Identifiants administrateur par défaut

- Email : `admin@visioncart.local`
- Mot de passe : `Admin123!`

> Changer via les variables `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans `.env`.
