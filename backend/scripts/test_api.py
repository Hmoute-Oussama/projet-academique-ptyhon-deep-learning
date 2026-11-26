"""Script de test rapide de tous les endpoints API."""
import os, sys
from io import BytesIO

os.environ['DATABASE_URL'] = 'sqlite:///c:/Users/Latitude 5550/Desktop/site e-com python/backend/var/visioncart.db'
os.environ['EXTRACTOR'] = 'classical'
os.environ['INDEX_BACKEND'] = 'numpy'
os.environ['MEDIA_ROOT'] = 'c:/Users/Latitude 5550/Desktop/site e-com python/backend/data/media'
os.environ['INDEX_DIR'] = 'c:/Users/Latitude 5550/Desktop/site e-com python/backend/data/index'

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app import create_app

app = create_app('development')
tests = []

with app.test_client() as c:
    r = c.get('/api/v1/health')
    tests.append(('GET /health', r.status_code, r.json.get('status')))

    r = c.get('/api/v1/meta')
    tests.append(('GET /meta', r.status_code, f"{r.json['catalog']['products']} products"))

    r = c.get('/api/v1/categories')
    tests.append(('GET /categories', r.status_code, f'{len(r.json)} categories'))

    r = c.get('/api/v1/brands')
    tests.append(('GET /brands', r.status_code, f'{len(r.json)} brands'))

    r = c.get('/api/v1/products?per_page=5')
    tests.append(('GET /products', r.status_code, f"{r.json['pagination']['total']} total"))

    r = c.get('/api/v1/products/suggestions?limit=4')
    tests.append(('GET /suggestions', r.status_code, f'{len(r.json["items"])} items'))

    r = c.get('/api/v1/products/appareil-photo-canon-eos-r50')
    tests.append(('GET /products/{slug}', r.status_code, (r.json.get('name') or 'err')[:30]))

    r = c.get('/api/v1/search/config')
    tests.append(('GET /search/config', r.status_code, f"ready={r.json['index_ready']}"))

    with open('data/media/products/placeholder.jpg', 'rb') as f:
        img = f.read()
    r = c.post('/api/v1/search/image',
        data={'image': (BytesIO(img), 'test.jpg'), 'top_k': '3'},
        content_type='multipart/form-data')
    tests.append(('POST /search/image', r.status_code, f'{r.json["returned"]} results'))

    r = c.post('/api/v1/search/text',
        json={'q': 'casque', 'per_page': 3},
        content_type='application/json')
    tests.append(('POST /search/text', r.status_code, f"{r.json['pagination']['total']} matches"))

    r = c.post('/api/v1/admin/auth/login',
        json={'email': 'admin@visioncart.local', 'password': 'Admin123!'},
        content_type='application/json')
    tests.append(('POST /admin/auth/login', r.status_code, 'ok' if 'access_token' in r.json else 'fail'))
    token = r.json.get('access_token', '')

    r = c.get('/api/v1/admin/stats', headers={'Authorization': f'Bearer {token}'})
    tests.append(('GET /admin/stats', r.status_code, f"{r.json.get('products', '?')} products"))

    r = c.get('/api/v1/metrics')
    tests.append(('GET /metrics', r.status_code, 'ok'))

passed = failed = 0
for name, code, detail in tests:
    ok = code < 400
    if ok:
        passed += 1
    else:
        failed += 1
    mark = 'OK' if ok else 'FAIL'
    print(f'  [{mark}] {name}: HTTP {code} — {detail}')

print(f'\n{passed} passed, {failed} failed')
sys.exit(0 if failed == 0 else 1)
