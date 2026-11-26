# VisionCart — Architecture & Contrat d'API v1

> Application web e-commerce avec **recherche d'articles par image** (CBIR — Content-Based Image Retrieval).
> Mini-projet *Python pour les sciences de données*.

---

## 1. Vue d'ensemble

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                        NAVIGATEUR (desktop / tablette / mobile)               │
│                                                                              │
│   React 18 + Vite + TypeScript + TailwindCSS                                  │
│   ├── Accueil dynamique (grille de suggestions aléatoires)                    │
│   ├── Zone de recherche (texte optionnel + image fichier / caméra)            │
│   ├── Page résultats (classés par similarité, scores explicables)             │
│   ├── Fiche produit                                                          │
│   └── Espace administrateur (CRUD produits, ré-indexation)                    │
└───────────────────────────────┬──────────────────────────────────────────────┘
                                │ HTTP / JSON  (REST, /api/v1)
                                │ multipart/form-data pour l'upload d'image
┌───────────────────────────────▼──────────────────────────────────────────────┐
│                          BACK-END  Flask 3 (API REST)                        │
│                                                                              │
│  API v1 (Blueprints)     → validation, pagination, erreurs normalisées       │
│  Services métier         → catalogue, images, recherche, ingestion           │
│  Moteur CBIR             → extracteur CNN + index vectoriel + scoring        │
│  Persistance SQLAlchemy  → produits, catégories, marques, images, embeddings │
└───────┬───────────────────────────────┬──────────────────────────────────────┘
        │                               │
        ▼                               ▼
┌───────────────────┐           ┌──────────────────────────────────────────────┐
│  PostgreSQL 16    │           │  Moteur de vision                            │
│  (Docker)         │           │  torchvision ResNet50 / MobileNetV3          │
│  ou SQLite (dev)  │           │  → vecteur 2048-d (ResNet50) / 960-d (MNV3)  │
│                   │           │  Index FAISS (IndexFlatIP) ou repli NumPy    │
└───────────────────┘           └──────────────────────────────────────────────┘
```

**Principe CBIR mis en œuvre** : chaque image du catalogue est encodée une seule fois
(à l'ajout / mise à jour du produit) et son vecteur est persisté. À chaque requête,
**seul le vecteur de l'image utilisateur est calculé**, puis comparé à l'index
(similarité cosinus ou distance euclidienne) et les résultats sont triés par pertinence.

---

## 2. Arborescence du dépôt

```
site e-com python/
├── .env.example                     # configuration d'exemple
├── docker-compose.yml               # postgres + backend + frontend
├── docs/
│   ├── ARCHITECTURE.md              # ce document (contrat d'API)
│   └── RAPPORT.md                   # rapport de projet
├── backend/
│   ├── requirements.txt / requirements-dev.txt
│   ├── pyproject.toml               # ruff, pytest
│   ├── Dockerfile
│   ├── alembic.ini
│   ├── migrations/                  # migrations Alembic
│   ├── wsgi.py                      # point d'entrée WSGI
│   ├── data/
│   │   ├── catalog/catalog.json     # catalogue source (produits)
│   │   ├── media/                   # images produits + miniatures (générées)
│   │   └── index/                   # index vectoriel (généré)
│   ├── scripts/
│   │   ├── build_dataset.py         # constitution des images du catalogue
│   │   ├── seed_catalog.py          # alimentation de la base
│   │   └── build_index.py           # calcul des embeddings + index
│   ├── app/
│   │   ├── __init__.py              # create_app()
│   │   ├── config.py                # configuration multi-environnement
│   │   ├── extensions.py            # db, migrate, cors, limiter
│   │   ├── errors.py                # exceptions métier + handlers
│   │   ├── logging_config.py        # logging structuré
│   │   ├── api/                     # blueprints REST v1
│   │   ├── models/                  # modèles SQLAlchemy 2
│   │   ├── schemas/                 # schémas Pydantic v2
│   │   ├── services/                # logique métier
│   │   │   ├── feature_extraction/  # extracteurs de caractéristiques
│   │   │   ├── vector_index.py      # index FAISS / NumPy
│   │   │   ├── search_service.py    # recherche + scoring hybride
│   │   │   ├── catalog_service.py
│   │   │   ├── image_service.py     # stockage / validation / miniatures
│   │   │   └── ingest_service.py    # calcul des embeddings produit
│   │   └── cli.py                   # commandes Flask CLI
│   └── tests/
└── frontend/
    ├── package.json / vite.config.ts / tailwind.config.ts / tsconfig.json
    └── src/
        ├── api/                     # client HTTP typé
        ├── components/              # UI réutilisable
        ├── pages/                   # Accueil, Résultats, Produit, Admin
        ├── hooks/                   # useImageSearch, useCatalog…
        ├── lib/                     # utils, formatters
        └── types/                   # types du contrat d'API
```

---

## 3. Modèle de données

| Table | Rôle | Colonnes principales |
|---|---|---|
| `categories` | Catégories produits | `id`, `slug` (unique), `name`, `description`, `position` |
| `brands` | Marques | `id`, `slug` (unique), `name`, `country` |
| `products` | Fiche produit | `id`, `sku` (unique), `slug` (unique), `name`, `description`, `price` (Numeric 10,2), `currency`, `stock`, `rating`, `category_id` FK, `brand_id` FK nullable, `is_active`, `created_at`, `updated_at` |
| `product_images` | Images d'un produit | `id`, `product_id` FK, `path`, `thumbnail_path`, `width`, `height`, `bytes`, `mime`, `sha256` (unique), `is_primary`, `created_at` |
| `image_embeddings` | Vecteur CBIR | `id`, `product_image_id` FK unique, `extractor` , `dimension`, `metric`, `vector` (BLOB float32 ou `ARRAY(Float)` en PG), `created_at`, `updated_at` |
| `admin_users` | Comptes admin | `id`, `email` (unique), `password_hash`, `full_name`, `is_active`, `last_login_at` |
| `search_logs` | Journal des recherches | `id`, `kind` (image/text/hybrid), `query_text`, `top_k`, `took_ms`, `result_count`, `created_at` |

Contraintes : index sur `products.slug`, `products.category_id`, `product_images.sha256` (déduplication),
`image_embeddings.product_image_id`. Suppression en cascade produit → images → embeddings.

---

## 4. Format des réponses

### 4.1 Succès
Le corps JSON est renvoyé **directement** (pas d'enveloppe `data`) pour les ressources unitaires,
et sous forme `{ items, pagination, facets }` pour les collections paginées.

### 4.2 Erreur normalisée

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Le fichier fourni n'est pas une image valide.",
    "details": [{ "field": "image", "issue": "unsupported_mime", "value": "application/pdf" }]
  },
  "request_id": "3f6c1e2a-9c3d-4f1e-9a0d-1b2c3d4e5f60"
}
```

| Code HTTP | `error.code` | Cas |
|---|---|---|
| 400 | `VALIDATION_ERROR` | paramètres/JSON invalides |
| 400 | `INVALID_IMAGE` | fichier non image, corrompu, format refusé |
| 404 | `NOT_FOUND` | ressource inexistante |
| 409 | `CONFLICT` | `sku`/`slug` déjà utilisé |
| 413 | `PAYLOAD_TOO_LARGE` | image > `UPLOAD_MAX_BYTES` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | MIME hors liste blanche |
| 422 | `IMAGE_TOO_SMALL` | dimensions < `UPLOAD_MIN_DIMENSION` |
| 429 | `RATE_LIMITED` | quota de requêtes dépassé |
| 401 | `UNAUTHORIZED` | jeton absent/expiré |
| 403 | `FORBIDDEN` | rôle insuffisant |
| 503 | `INDEX_UNAVAILABLE` | index vectoriel non construit |
| 500 | `INTERNAL_ERROR` | erreur inattendue (masquée en production) |

Toutes les réponses embarquent l'en-tête `X-Request-ID`.

---

## 5. Contrat d'API — `/api/v1`

Base URL en développement : `http://localhost:5000/api/v1`

### 5.1 Types partagés

```ts
type CategoryRef = { id: number; slug: string; name: string };
type BrandRef    = { id: number; slug: string; name: string };

type Product = {
  id: number;
  sku: string;
  slug: string;
  name: string;
  description: string;
  price: number;              // 1299.00
  currency: string;           // "EUR"
  stock: number;
  rating: number | null;      // 0..5
  category: CategoryRef | null;
  brand: BrandRef | null;
  image_url: string;          // absolue : http://localhost:5000/media/products/xxx.jpg
  thumbnail_url: string;
  created_at: string;         // ISO-8601 UTC
  updated_at: string;
};

type Pagination = {
  page: number; per_page: number; total: number; pages: number;
  has_next: boolean; has_prev: boolean;
};

type Facets = {
  categories: { slug: string; name: string; count: number }[];
  brands:     { slug: string; name: string; count: number }[];
  price:      { min: number; max: number };
};

type PagedProducts = { items: Product[]; pagination: Pagination; facets: Facets };
```

---

### 5.2 Santé & méta

#### `GET /health`
```json
{
  "status": "ok",
  "version": "1.0.0",
  "environment": "development",
  "uptime_s": 42.7,
  "checks": { "database": "ok", "index": "ok", "extractor": "ok" }
}
```
`status` vaut `ok` | `degraded`. Codes : 200, 503.

#### `GET /meta`
Configuration publique du moteur (affichée dans l'UI « À propos / Paramètres »).
```json
{
  "app_name": "VisionCart",
  "version": "1.0.0",
  "engine": {
    "extractor": "resnet50",
    "embedding_dim": 2048,
    "metric": "cosine",
    "index_backend": "faiss",
    "index_ready": true
  },
  "limits": {
    "max_upload_bytes": 5242880,
    "allowed_mimes": ["image/jpeg", "image/png", "image/webp", "image/bmp"],
    "min_dimension": 64,
    "max_top_k": 60
  },
  "catalog": { "products": 48, "categories": 6, "brands": 24, "images": 48 }
}
```

---

### 5.3 Catalogue

#### `GET /categories`
```json
[{ "id": 1, "slug": "electronique", "name": "Électronique", "description": "…", "product_count": 8 }]
```

#### `GET /brands`
```json
[{ "id": 1, "slug": "canon", "name": "Canon", "product_count": 3 }]
```

#### `GET /products`
Paramètres de requête :

| Paramètre | Type | Défaut | Description |
|---|---|---|---|
| `page` | int ≥ 1 | 1 | page courante |
| `per_page` | int 1..60 | 24 | taille de page |
| `q` | string | — | recherche plein texte (nom, description, marque, catégorie) |
| `category` | string (répétable) | — | slugs de catégories |
| `brand` | string (répétable) | — | slugs de marques |
| `min_price` / `max_price` | float | — | filtre de prix |
| `in_stock` | bool | — | `true` ⇒ `stock > 0` |
| `sort` | enum | `relevance` | `relevance` \| `price_asc` \| `price_desc` \| `newest` \| `rating` |
| `seed` | int | — | graine de tri aléatoire stable |

Réponse : `PagedProducts` (200).

#### `GET /products/suggestions`
Produits tirés **aléatoirement** à chaque appel (diversité des catégories garantie).

| Paramètre | Type | Défaut |
|---|---|---|
| `limit` | int 1..48 | 12 |
| `exclude_category` | string | — |

```json
{ "items": [ /* Product[] */ ], "generated_at": "2026-11-10T18:00:00Z" }
```

#### `GET /products/{slug}`
`Product` complet + `gallery: string[]` (URLs d'images supplémentaires) + `related: Product[]`.
Codes : 200, 404.

---

### 5.4 Recherche

#### `GET /search/config`
```json
{
  "extractor": "resnet50",
  "embedding_dim": 2048,
  "metric": "cosine",
  "index_backend": "faiss",
  "index_ready": true,
  "indexed_products": 48,
  "default_top_k": 24,
  "max_top_k": 60,
  "min_score": 0.15,
  "hybrid_enabled": true,
  "blend_alpha": 0.7
}
```

#### `POST /search/image`
Recherche CBIR principale. **`Content-Type: multipart/form-data`**.

| Champ | Type | Requis | Description |
|---|---|---|---|
| `image` | file | oui | image requête (JPEG/PNG/WebP/BMP) |
| `q` | string | non | texte optionnel ⇒ recherche **hybride** |
| `top_k` | int | non | défaut `SEARCH_DEFAULT_TOP_K` |
| `category` | string | non | restreint le catalogue à une catégorie (slug) |
| `min_score` | float | non | seuil de pertinence (défaut `SEARCH_MIN_SCORE`) |
| `use_camera` | bool | non | purement indicatif (télémétrie) |

Réponse 200 :

```json
{
  "query": {
    "text": "camera",
    "top_k": 12,
    "category": "electronique",
    "min_score": 0.15,
    "has_image": true,
    "image": { "filename": "photo.jpg", "mime": "image/jpeg", "width": 1024, "height": 768, "sha256": "ab12…" }
  },
  "engine": { "extractor": "resnet50", "embedding_dim": 2048, "metric": "cosine", "index_backend": "faiss" },
  "took_ms": 143.2,
  "candidates": 48,
  "returned": 3,
  "results": [
    {
      "rank": 1,
      "score": 0.9123,
      "visual_score": 0.9123,
      "text_score": 0.0,
      "similarity_percent": 91.2,
      "matched_on": "visual",
      "product": { /* Product */ }
    }
  ],
  "message": null
}
```

* `score` : score final ∈ [0, 1], décroissant.
* Si aucun résultat ≥ `min_score`, `results: []` et
  `message: "Aucun article suffisamment proche n'a été trouvé dans le catalogue."`
* Erreurs : 400 `INVALID_IMAGE`, 413, 415, 422, 429, 503 `INDEX_UNAVAILABLE`.

#### `POST /search/text`
`application/json` — recherche textuelle indépendante.

```json
{ "q": "casque bluetooth", "page": 1, "per_page": 12, "category": "electronique" }
```
Réponse : `PagedProducts` enrichi de `"query": { "q": "…" }`. Si `q` est vide ⇒ 400.

#### `GET /search/history?limit=20`
Derniers `search_logs` (télémétrie d'usage). Réponse : `{ "items": [ … ] }`.

---

### 5.5 Administration (JWT requis)

Toutes les routes `/admin/*` exigent `Authorization: Bearer <access_token>`
**sauf** `POST /admin/auth/login`.

#### `POST /admin/auth/login`
```json
{ "email": "admin@visioncart.local", "password": "Admin123!" }
→ 200 { "access_token": "…", "refresh_token": "…", "token_type": "Bearer", "expires_in": 3600,
        "user": { "id": 1, "email": "…", "full_name": "Administrateur" } }
```
Erreurs : 401 `UNAUTHORIZED`.

#### `POST /admin/auth/refresh`
```json
{ "refresh_token": "…" } → 200 { "access_token": "…", "expires_in": 3600 }
```

#### `GET /admin/me` → `{ "id", "email", "full_name", "last_login_at" }`

#### `GET /admin/products?page&per_page&q&is_active` → `PagedProducts` (inclut les inactifs).

#### `POST /admin/products`
`multipart/form-data` — le champ `payload` contient le JSON produit, `image` le fichier image.

| Champ | Type | Requis |
|---|---|---|
| `payload` | JSON string | oui — `{ sku, name, description, price, currency, stock, rating, category_slug, brand_slug, is_active }` |
| `image` | file | oui (à la création) |

→ 201 `Product`. Le vecteur de caractéristiques est calculé et indexé **immédiatement**.
Erreurs : 400, 409 `CONFLICT`, 415.

#### `PUT /admin/products/{id}`
`multipart/form-data` ou `application/json`. Si une nouvelle `image` est fournie,
l'ancien embedding est invalidé et **recalculé automatiquement**.

#### `DELETE /admin/products/{id}` → 204 (cascade images + embeddings, retrait de l'index).

#### `POST /admin/products/{id}/reindex` → 200 `{ "product_id": 3, "reindexed": 1, "took_ms": 88.4 }`

#### `POST /admin/reindex`
Ré-indexation complète : `{ "scope": "all" | "missing" | "stale", "force": false }`
→ 200 `{ "processed": 48, "skipped": 0, "failed": 0, "took_ms": 5230.1, "index_backend": "faiss" }`

#### `GET /admin/stats`
```json
{
  "products": 48, "active_products": 48, "categories": 6, "brands": 24,
  "images": 48, "embeddings": 48, "missing_embeddings": 0,
  "index": { "backend": "faiss", "dimension": 2048, "vectors": 48, "ready": true },
  "disk": { "media_bytes": 12345678 }
}
```

---

### 5.6 Métriques

#### `GET /metrics`
```json
{
  "uptime_s": 120.5,
  "requests": { "total": 512, "by_status": { "200": 480, "404": 12, "500": 1 }, "avg_latency_ms": 38.4 },
  "searches": { "image": 24, "text": 9, "hybrid": 5, "avg_took_ms": 121.6 }
}
```

---

## 6. Pipeline CBIR (détail d'implémentation)

```
Image requête (upload)
   │
   ├─ 1. Validation         ImageService.validate()  → MIME en liste blanche, taille, dimensions,
   │                          vérification d'intégrité via Pillow (Image.verify) + anti-bomb
   ├─ 2. Prétraitement       redimensionnement (resize 256 + CenterCrop 224), RGB, normalisation
   │                          ImageNet : mean=[0.485,0.456,0.406] std=[0.229,0.224,0.225]
   ├─ 3. Extraction          Net.forward_features() → global average pooling
   │                          ResNet50       → 2048 dims
   │                          MobileNetV3-L  → 960 dims
   │                          Classical      → 512 dims (histogrammes HSV + moments + HOG-lite, repli sans torch)
   ├─ 4. Normalisation L2    ‖v‖₂ = 1 ⇒ le produit scalaire == similarité cosinus
   ├─ 5. Recherche index     FAISS IndexFlatIP  (ou NumPy @ en repli)
   ├─ 6. Filtrage            catégorie, min_score, exclusions
   ├─ 7. Score hybride       score = α·visuel + (1-α)·textuel  (α = SEARCH_BLEND_ALPHA si `q` fourni)
   └─ 8. Classement          tri décroissant, top_k, explication (« matched_on »)
```

**Pourquoi la similarité cosinus ?** Les vecteurs étant normalisés L2, le produit scalaire
est équivalent au cosinus : `cos(u,v) = u·v`. Avec FAISS `IndexFlatIP` on obtient donc une
recherche exacte des plus proches voisins en une seule opération matricielle, sans artefacts
d'échelle liés à la magnitude des activations CNN. La similarité cosinus est invariante à
l'éclairage global et à l'exposition, ce qui est décisif en recherche visuelle de produits.

**Pourquoi pré-calculer les vecteurs ?** Le catalogue est statique entre deux mises à jour.
Recalculer 48 (ou 10 000) vecteurs par requête coûterait plusieurs secondes, alors que
l'encodage de la seule requête prend quelques dizaines de millisecondes. C'est l'exigence
de performance non fonctionnelle du cahier des charges.

---

## 7. Configuration

Voir [.env.example](../.env.example). Toutes les valeurs sont surchargeables par
variables d'environnement ; `app/config.py` expose `DevelopmentConfig`, `TestingConfig`,
`ProductionConfig`.

---

## 8. Stratégie de test

| Niveau | Cible | Outil |
|---|---|---|
| Unitaire | extracteurs, prétraitement, index, scoring, validators | pytest |
| Intégration API | tous les endpoints, codes d'erreur, pagination, auth | pytest + client Flask |
| Données | intégrité du catalogue, présence des images, embeddings | pytest |
| Qualité | lint + imports + complexité | ruff |

Objectif de couverture : ≥ 80 % sur `app/services` et `app/api`.

---

## 9. Conventions

* **Nommage** : `snake_case` Python, `camelCase` TypeScript côté front.
* **Erreurs** : jamais de `abort()` brut ; on lève une `VisionCartError` typée.
* **Réponses** : jamais de `datetime` brut — toujours ISO-8601 UTC suffixé `Z`.
* **Argent** : `Decimal` en base, `float` (2 décimales) en JSON.
* **Images** : chemins **relatifs** en base, URLs **absolues** en JSON.
