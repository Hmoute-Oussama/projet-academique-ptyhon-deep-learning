"""
VisionCart — Blueprint GET /metrics.
"""

from __future__ import annotations

import time

from flask import Blueprint, current_app, jsonify
from sqlalchemy import func, select

from ..extensions import db
from ..models import SearchLog

bp = Blueprint("metrics", __name__)

# Compteurs simples en mémoire (réinitialisés au redémarrage)
_start_time = time.time()
_request_counts: dict[str, int] = {}
_total_latency: list[float] = []


@bp.get("/metrics")
def metrics():
    uptime = round(time.time() - _start_time, 1)

    # Statistiques de recherche depuis la base
    search_stats = db.session.execute(
        select(SearchLog.kind, func.count(SearchLog.id), func.avg(SearchLog.took_ms))
        .group_by(SearchLog.kind)
    ).all()

    image_count = text_count = hybrid_count = 0
    avg_took_ms = 0.0
    total_searches = 0
    all_took = []

    for kind, count, avg in search_stats:
        total_searches += count
        if avg:
            all_took.extend([avg] * count)
        if kind == "image":
            image_count = count
        elif kind == "text":
            text_count = count
        elif kind == "hybrid":
            hybrid_count = count

    if all_took:
        avg_took_ms = round(sum(all_took) / len(all_took), 1)

    return jsonify({
        "uptime_s": uptime,
        "requests": {
            "total": total_searches,
            "by_status": {},
            "avg_latency_ms": avg_took_ms,
        },
        "searches": {
            "image": image_count,
            "text": text_count,
            "hybrid": hybrid_count,
            "avg_took_ms": avg_took_ms,
        },
    })
