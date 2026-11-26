"""Vérifie que la recherche CBIR retourne des scores variés (pas tous 1.0)."""
import os, glob, sys
from io import BytesIO
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
os.environ['DATABASE_URL'] = 'sqlite:///c:/Users/Latitude 5550/Desktop/site e-com python/backend/var/visioncart.db'
os.environ['EXTRACTOR'] = 'classical'
os.environ['INDEX_BACKEND'] = 'numpy'
os.environ['MEDIA_ROOT'] = 'c:/Users/Latitude 5550/Desktop/site e-com python/backend/data/media'
os.environ['INDEX_DIR'] = 'c:/Users/Latitude 5550/Desktop/site e-com python/backend/data/index'

from app import create_app
app = create_app('development')

with app.test_client() as c:
    imgs = [i for i in glob.glob('data/media/products/*.jpg')
            if 'thumb' not in i and 'placeholder' not in i]
    if not imgs:
        print("No real images found!")
        sys.exit(1)

    with open(imgs[0], 'rb') as f:
        img = f.read()

    r = c.post('/api/v1/search/image',
               data={'image': (BytesIO(img), 'query.jpg'), 'top_k': '5'},
               content_type='multipart/form-data')

    d = r.json
    print(f"HTTP {r.status_code} | {d['returned']} resultats sur {d['candidates']} candidats | {d['took_ms']:.1f}ms")
    scores = []
    for item in d['results']:
        name = item['product']['name'][:35]
        score = item['score']
        scores.append(score)
        print(f"  #{item['rank']}  {score:.4f} ({item['similarity_percent']:.1f}%)  {name}")

    if len(set(round(s, 4) for s in scores)) == 1:
        print("\nWARN: tous les scores sont identiques - la recherche ne discrimine pas!")
        sys.exit(1)
    else:
        print(f"\nOK: scores varies de {min(scores):.4f} a {max(scores):.4f}")
