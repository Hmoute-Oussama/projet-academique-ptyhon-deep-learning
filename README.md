# VisionCart — Application e-commerce avec recherche par image (CBIR)

Application web complète : catalogue e-commerce + moteur de recherche d'articles par image
basé sur des réseaux de neurones convolutifs (CNN).

**Stack** : Flask 3 · SQLAlchemy 2 · Alembic · Pydantic v2 · PyTorch/open_clip (CLIP ViT-B/32, ResNet50, MobileNetV3) · FAISS + repli NumPy · React 18 + Vite + TypeScript + Tailwind CSS · PostgreSQL (Docker) + SQLite (dev)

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

# (Optionnel) PyTorch/open_clip pour CLIP, ResNet50 et MobileNetV3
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

# Peupler le catalogue (48 produits, 6 catégories, 36 marques)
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

### Vue d'ensemble

```mermaid
flowchart LR
    USER["Utilisateur"]
    ADMIN["Administrateur"]

    subgraph CLIENT["1. Frontend — React / TypeScript"]
        direction TB
        UI["Catalogue et fiches produit<br/>React Router · React Query"]
        SEARCHUI["Recherche visuelle<br/>upload · résultats<br/>sessionStorage"]
        ADMINUI["Administration<br/>produits · statistiques · réindexation"]
    end

    subgraph API["2. API REST — Flask"]
        direction TB
        ROUTES["Blueprints Flask<br/>/products · /search · /admin"]
        CONTRACT["Contrat API<br/>Pydantic · erreurs normalisées<br/>request ID"]
    end

    subgraph SERVICES["3. Services métier"]
        direction TB
        CATALOG["CatalogService<br/>produits · catégories · facettes"]
        SEARCH["SearchService<br/>recherche image · similarité"]
        INGEST["IngestService<br/>embeddings · réindexation"]
        MEDIA["ImageService<br/>validation · stockage · thumbnails"]
    end

    subgraph ML["4. Moteur de recherche visuelle"]
        direction TB
        CLIP["Extracteur CLIP<br/>image → embedding 512D<br/>similarité cosinus"]
    end

    subgraph MODEL["5. Modèle et persistance"]
        direction TB
        MODELS["Modèles SQLAlchemy<br/>Product · ProductImage · ImageEmbedding<br/>Category · Brand · SearchLog"]
        DB[("Base de données<br/>SQLite en développement<br/>PostgreSQL en production")]
        FILES[("Fichiers médias<br/>images originales<br/>thumbnails WebP")]
        INDEX[("Index vectoriel<br/>NumPy / FAISS<br/>vecteurs + identifiants")]
    end

    subgraph EXTERNAL["6. Source externe optionnelle"]
        direction TB
        DUMMY["API DummyJSON<br/>jeu de données de démonstration"]
    end

    USER -->|"consulte"| UI
    USER -->|"upload une image"| SEARCHUI
    ADMIN -->|"gère le catalogue"| ADMINUI

    UI <-->|"HTTP · JSON"| ROUTES
    SEARCHUI <-->|"HTTP · JSON"| ROUTES
    ADMINUI <-->|"HTTP · JSON"| ROUTES

    ROUTES <-->|"valide · formate"| CONTRACT

    ROUTES -->|"catalogue"| CATALOG
    ROUTES -->|"recherche texte"| CATALOG
    ROUTES -->|"recherche image"| SEARCH
    ROUTES -->|"upload"| MEDIA
    ROUTES -->|"réindexation"| INGEST

    CATALOG -->|"requêtes"| MODELS
    SEARCH -->|"récupère les produits"| MODELS
    SEARCH -->|"embedding requête"| CLIP
    SEARCH -->|"top_k"| INDEX

    INGEST -->|"embedding des images"| CLIP
    INGEST -->|"construit · met à jour"| INDEX
    INGEST -->|"enregistre les embeddings"| MODELS

    MEDIA -->|"métadonnées"| MODELS
    MEDIA -->|"écrit les images"| FILES

    MODELS -->|"persiste"| DB

    DUMMY -->|"import initial du catalogue"| INGEST

    classDef client fill:#17233f,stroke:#6fa7e8,color:#ffffff;
    classDef api fill:#241d38,stroke:#b4a8f5,color:#ffffff;
    classDef service fill:#132c27,stroke:#4cc38a,color:#ffffff;
    classDef model fill:#1c2a33,stroke:#7dc4e4,color:#ffffff;
    classDef database fill:#302516,stroke:#f2b03d,color:#ffffff;
    classDef external fill:#3a1b1b,stroke:#ef7d7d,color:#ffffff;

    class USER,UI,SEARCHUI,ADMINUI client;
    class ROUTES,CONTRACT api;
    class CATALOG,SEARCH,INGEST,MEDIA,CLIP service;
    class MODELS model;
    class DB,FILES,INDEX database;
    class DUMMY external;

    linkStyle default stroke:#8a8fa3,stroke-width:2px,stroke-dasharray:9 5,stroke-dashoffset:900,animation:dash 25s linear infinite;
```

### Architecture technique

```mermaid
flowchart LR
    subgraph S1["1 · Client et livraison"]
        direction TB
        U["Utilisateur"]
        A["Administrateur"]

        UI["React 18 · TypeScript · Vite<br/>React Router · Tailwind"]
        RQ["TanStack Query<br/>cache · mutations · état serveur"]
        IMG["Recherche image<br/>validation MIME / taille / dimensions<br/>multipart/form-data"]
        ADM["Administration sans login<br/>CRUD · upload · réindexation"]
        SS["sessionStorage<br/>résultats + miniature requête"]
        WEB["Livraison frontend<br/>dev : Vite :5173 + proxy /api,/media<br/>prod : Vite preview :4173"]

        U --> UI
        U --> IMG
        A --> ADM
        UI --> RQ
        IMG --> RQ
        ADM --> RQ
        IMG -->|"persistance locale"| SS
        RQ -->|"Axios"| WEB
    end

    subgraph S2["2 · API Flask"]
        direction TB
        FLASK["Application factory Flask<br/>blueprints sous /api/v1"]
        MID["Middleware transverse<br/>CORS · Flask-Limiter · request_id<br/>erreurs JSON normalisées<br/>en-têtes de sécurité"]
        ROUTES["Routes<br/>products · search · admin<br/>health · meta · metrics<br/>validation Pydantic v2 pour JSON"]
        MEDIAAPI["GET /media/...<br/>send_from_directory"]

        FLASK --> MID
        MID --> ROUTES
        FLASK --> MEDIAAPI
    end

    subgraph S3["3 · Services métier"]
        direction TB
        CAT["CatalogService<br/>pagination · facettes · filtres<br/>produits actifs par défaut"]
        SEARCH["SearchService singleton<br/>extracteur + index par process<br/>recherche image / hybride"]
        ADMIN["Handlers admin<br/>transactions SQL · cleanup média<br/>synchronisation incrémentale index"]
        INGEST["IngestService<br/>embedding de l'image primaire<br/>reindex all / missing / stale"]
        IMAGE["ImageService<br/>Pillow · MIME · 5 MiB · 64–8000 px<br/>RGB · miniature 512×512"]

        ROUTES -->|"catalogue + search/text"| CAT
        ROUTES -->|"search/image + config"| SEARCH
        ROUTES -->|"CRUD + reindex + stats"| ADMIN
        ROUTES -->|"upload admin"| IMAGE

        ADMIN --> CAT
        ADMIN --> INGEST
        ADMIN --> IMAGE
    end

    subgraph S4["4 · Pipeline CBIR"]
        direction TB
        CLIP["CLIP ViT-B/32<br/>Pillow RGB · TTA ×4<br/>original + flip + 2 crops<br/>moyenne puis normalisation L2<br/>float32 · 512 dimensions"]
        IDX["VectorIndex<br/>FAISS IndexFlatIP<br/>fallback NumPy matmul<br/>inner product = cosine"]
        RANK["Hydration SQL + ranking<br/>candidate pool : 500<br/>produits actifs + filtre catégorie<br/>score = 0.7 visuel + 0.3 texte<br/>min_score · top_k ≤ 60"]

        SEARCH -->|"1 · extraction requête"| CLIP
        CLIP -->|"2 · vecteur normalisé"| IDX
        IDX -->|"3 · IDs + scores visuels"| RANK
        RANK -->|"4 · résultats sérialisés"| ROUTES
        RANK -->|"jointures SQL"| ORM

        INGEST -->|"même extracteur"| CLIP
        INGEST -->|"reconstruction de l'index"| IDX
    end

    subgraph S5["5 · Persistance"]
        direction TB
        ORM["SQLAlchemy 2<br/>Product · Category · Brand<br/>ProductImage · ImageEmbedding<br/>SearchLog"]
        BLOB["ImageEmbedding.vector<br/>LargeBinary · float32<br/>dimension + extractor"]
        DB[("SQLite dev<br/>PostgreSQL 16 prod<br/>migrations Alembic")]
        MEDIA[("data/media/products<br/>originaux + miniatures<br/>SHA-256")]
        INDEXFILES[("data/index<br/>vectors.index.npy : matrice N×D<br/>vectors.meta : IDs / backend / dimension")]
        LOG[("SearchLog<br/>image · texte · hybride<br/>query · top_k · took_ms<br/>result_count · created_at")]

        CAT --> ORM
        ADMIN --> ORM
        ORM -->|"SQL"| DB

        CLIP -->|"vecteurs catalogue"| BLOB
        INGEST --> BLOB
        BLOB --> ORM

        IMAGE -->|"originaux + miniatures"| MEDIA
        MEDIAAPI -->|"lecture fichiers"| MEDIA

        IDX <-->|"load / save"| INDEXFILES

        SEARCH -->|"télémétrie"| LOG
        ROUTES -->|"log recherche texte"| LOG
        LOG --> DB
    end

    subgraph S6["6 · Exploitation et ressources externes"]
        direction TB
        HF["Hugging Face Hub<br/>poids CLIP pretrained openai"]
        SEED["DummyJSON<br/>script d'import du catalogue"]
        OBS["Observabilité<br/>/health · /meta · /metrics<br/>agrégats SearchLog + état index<br/>compteurs requêtes en mémoire"]
        WSGI["Runtime backend<br/>dev : Flask :5000<br/>prod : Waitress :5000"]
        PREVIEW["Runtime frontend prod<br/>Vite preview :4173"]
        COMPOSE["Docker Compose<br/>backend · frontend · postgres<br/>volumes persistants media + index"]

        HF -->|"chargement initial"| CLIP
        SEED -->|"catalogue + médias"| CAT
        SEED -->|"indexation initiale"| INGEST

        ROUTES -->|"endpoints observabilité"| OBS
        OBS -->|"agrège"| LOG
        OBS -->|"backend · dimension · vecteurs"| IDX

        WSGI -->|"WSGI"| FLASK
        PREVIEW -->|"SPA statique"| WEB
        COMPOSE --> WSGI
        COMPOSE --> PREVIEW
        COMPOSE --> DB
    end

    WEB -->|"HTTP / JSON<br/>multipart pour l'image"| FLASK

    class U,A actor;
    class UI,RQ,IMG,ADM,SS,WEB client;
    class FLASK,MID,ROUTES,MEDIAAPI api;
    class CAT,SEARCH,ADMIN,INGEST,IMAGE service;
    class CLIP,IDX,RANK engine;
    class ORM,BLOB,DB,MEDIA,INDEXFILES,LOG storage;
    class HF,SEED external;
    class OBS,WSGI,PREVIEW,COMPOSE ops;

    classDef actor fill:#0f172a,stroke:#e2e8f0,color:#f8fafc,stroke-width:2px;
    classDef client fill:#172554,stroke:#3b82f6,color:#dbeafe,stroke-width:2px;
    classDef api fill:#312e81,stroke:#818cf8,color:#e0e7ff,stroke-width:2px;
    classDef service fill:#164e63,stroke:#22d3ee,color:#cffafe,stroke-width:2px;
    classDef engine fill:#3b0764,stroke:#c084fc,color:#f3e8ff,stroke-width:2px;
    classDef storage fill:#4c1d95,stroke:#a78bfa,color:#ede9fe,stroke-width:2px;
    classDef external fill:#1f2937,stroke:#9ca3af,color:#f3f4f6,stroke-width:2px,stroke-dasharray:4 4;
    classDef ops fill:#3f2d1d,stroke:#f59e0b,color:#fef3c7,stroke-width:2px;

    style S1 fill:#0b1220,stroke:#1d4ed8,color:#dbeafe,stroke-width:2px;
    style S2 fill:#11112b,stroke:#4f46e5,color:#e0e7ff,stroke-width:2px;
    style S3 fill:#082f49,stroke:#0891b2,color:#cffafe,stroke-width:2px;
    style S4 fill:#2e1065,stroke:#9333ea,color:#f3e8ff,stroke-width:2px;
    style S5 fill:#2e1065,stroke:#7c3aed,color:#ede9fe,stroke-width:2px;
    style S6 fill:#231807,stroke:#d97706,color:#fef3c7,stroke-width:2px;

    linkStyle default stroke:#8a8fa3,stroke-width:2px,stroke-dasharray:9 5,stroke-dashoffset:900,animation:dash 25s linear infinite;
```

> Les routes `/admin/*` et `/search/history` sont volontairement publiques dans cette version : aucun JWT ni garde d'authentification n'est présent.

### Pipeline CBIR — recherche par image

Le catalogue est indexé hors ligne. Chaque requête réutilise le même extracteur et le même index vectoriel pour produire un classement de similarité.

```mermaid
flowchart LR
    subgraph I["1 · Indexation du catalogue — hors ligne"]
        direction TB
        SRC[("ProductImage<br/>image primaire")]
        INGEST["IngestService<br/>lecture image + persistance"]
        EXTRACT1["CLIP ViT-B/32<br/>TTA ×4 · moyenne · L2"]
        EMBED[("ImageEmbedding<br/>LargeBinary · float32[512]")]
        BUILD["VectorIndex.build<br/>matrice N×D + image_ids"]
        FILES[("data/index<br/>vectors.index.npy<br/>vectors.meta")]

        SRC --> INGEST --> EXTRACT1 --> EMBED --> BUILD --> FILES
    end

    subgraph Q["2 · Requête et validation"]
        direction TB
        INPUT["Image requête"]
        CLIENT["useImageSearch<br/>MIME · taille · dimensions"]
        API["POST /search/image<br/>multipart/form-data<br/>top_k · min_score · catégorie · q"]

        INPUT --> CLIENT --> API
    end

    subgraph E["3 · Embedding requête"]
        direction TB
        RGB["SearchService<br/>Pillow : décodage + conversion RGB"]
        EXTRACT2["CLIP ViT-B/32<br/>TTA ×4 : original + flip + 2 crops"]
        NORM["Moyenne + normalisation L2<br/>float32[512]"]

        API --> RGB --> EXTRACT2 --> NORM
    end

    subgraph V["4 · Recherche vectorielle"]
        direction TB
        SEARCH["VectorIndex.search<br/>FAISS IndexFlatIP<br/>fallback NumPy @"]
        CAND["Candidats<br/>max(500, top_k × 10)<br/>inner product = cosine"]

        NORM --> SEARCH --> CAND
        FILES -.->|"load"| SEARCH
    end

    subgraph R["5 · Hydratation, filtrage et ranking"]
        direction TB
        SQL["Hydration SQLAlchemy<br/>ProductImage → Product<br/>catégorie · marque · images"]
        ACTIVE["Produits actifs<br/>+ filtre catégorie"]
        TEXT["q optionnel<br/>score texte par présence de tokens"]
        BLEND["Score hybride<br/>0.7 × visuel + 0.3 × texte"]
        THRESH["Seuil min_score 0.15 par défaut<br/>tri décroissant<br/>top_k 24 par défaut · max 60"]

        CAND --> SQL --> ACTIVE --> BLEND --> THRESH
        TEXT --> BLEND
    end

    subgraph O["6 · Réponse et télémétrie"]
        direction TB
        JSON["JSON<br/>results · scores · produits<br/>engine · took_ms · candidates"]
        LOG[("SearchLog<br/>kind · query · top_k<br/>took_ms · result_count")]

        THRESH --> JSON
        THRESH --> LOG
    end

    class INPUT,CLIENT,API input;
    class RGB,EXTRACT2,NORM model;
    class INGEST,BUILD service;
    class EXTRACT1 model;
    class SEARCH,CAND vector;
    class SQL,ACTIVE,TEXT,BLEND,THRESH ranking;
    class JSON output;
    class SRC,EMBED,FILES,LOG storage;

    classDef input fill:#172554,stroke:#3b82f6,color:#dbeafe,stroke-width:2px;
    classDef model fill:#3b0764,stroke:#c084fc,color:#f3e8ff,stroke-width:2px;
    classDef service fill:#164e63,stroke:#22d3ee,color:#cffafe,stroke-width:2px;
    classDef vector fill:#312e81,stroke:#818cf8,color:#e0e7ff,stroke-width:2px;
    classDef ranking fill:#082f49,stroke:#2dd4bf,color:#ccfbf1,stroke-width:2px;
    classDef output fill:#14532d,stroke:#4ade80,color:#dcfce7,stroke-width:2px;
    classDef storage fill:#4c1d95,stroke:#a78bfa,color:#ede9fe,stroke-width:2px;

    style I fill:#11112b,stroke:#4f46e5,color:#e0e7ff,stroke-width:2px;
    style Q fill:#0b1220,stroke:#1d4ed8,color:#dbeafe,stroke-width:2px;
    style E fill:#2e1065,stroke:#9333ea,color:#f3e8ff,stroke-width:2px;
    style V fill:#11112b,stroke:#4f46e5,color:#e0e7ff,stroke-width:2px;
    style R fill:#082f49,stroke:#0891b2,color:#cffafe,stroke-width:2px;
    style O fill:#14532d,stroke:#22c55e,color:#dcfce7,stroke-width:2px;

    linkStyle default stroke:#8a8fa3,stroke-width:2px,stroke-dasharray:9 5,stroke-dashoffset:900,animation:dash 25s linear infinite;
```

### Extracteurs disponibles

| `EXTRACTOR` | Dimension | Prérequis |
|---|---|---|
| `clip` | 512 | PyTorch + open_clip |
| `resnet50` (défaut de la configuration) | 2048 | PyTorch + torchvision |
| `resnet50_multilayer` | 3072 | PyTorch + torchvision |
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
| `GET` | `/api/v1/admin/stats` | Statistiques d'administration |
| `POST` | `/api/v1/admin/reindex` | Ré-indexation globale |

---

## Administration

Le tableau de bord est accessible directement sur **http://localhost:5173/admin**.
Aucune connexion ni aucun jeton n'est requis.
