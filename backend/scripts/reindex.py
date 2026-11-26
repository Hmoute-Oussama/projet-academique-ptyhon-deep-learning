"""Reconstruit l'index avec le nouvel extracteur (CLIP par defaut)."""
import os, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

os.environ['DATABASE_URL'] = 'sqlite:///c:/Users/Latitude 5550/Desktop/site e-com python/backend/var/visioncart.db'
os.environ['MEDIA_ROOT'] = 'c:/Users/Latitude 5550/Desktop/site e-com python/backend/data/media'
os.environ['INDEX_DIR'] = 'c:/Users/Latitude 5550/Desktop/site e-com python/backend/data/index'
os.environ.setdefault('EXTRACTOR', 'clip')
os.environ.setdefault('INDEX_BACKEND', 'numpy')
os.environ['WARMUP_ON_START'] = 'false'

from app import create_app
app = create_app('development')

with app.app_context():
    from app.services.search_service import SearchService
    from app.services.ingest_service import IngestService

    SearchService.reset_instance()
    svc = SearchService.get_instance(app.config)
    print(f"Extracteur: {svc.extractor.name}, dim: {svc.extractor.embedding_dim}")

    ingest = IngestService(extractor=svc.extractor, media_root=app.config['MEDIA_ROOT'])
    result = ingest.reindex(scope='all', force=True)
    print(f"Embeddings: {result['processed']} calcules ({result['took_ms']:.0f} ms)")

    ids, matrix = ingest.build_index_from_db()
    print(f"Matrix shape: {matrix.shape}")

    if len(ids) > 0:
        svc.index.build(ids, matrix)
        svc.index.save()
        print(f"Index sauvegarde: {len(ids)} vecteurs {svc.extractor.embedding_dim}d | {svc.index.backend}")
    else:
        print("Aucun vecteur calcule.")
