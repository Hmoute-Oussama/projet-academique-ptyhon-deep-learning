"""Affiche le résultat d'une recherche CBIR."""
import json

with open("c:/Users/Latitude 5550/Desktop/site e-com python/backend/data/search_result.json") as f:
    d = json.load(f)

print(f"Returned: {d['returned']} in {d['took_ms']:.0f}ms | Engine: {d['engine']['extractor']} {d['engine']['embedding_dim']}d")
for r in d["results"]:
    name = r["product"]["name"][:45]
    print(f"  #{r['rank']} {r['similarity_percent']:.1f}% {name}")
