"""
GIO.S Media Inspection & Heatmap Worker (Python 3.14 FastAPI)
Runs inside ~/platforma/venv using uvicorn/gunicorn.
Integrates /home/ubuntu/platforma/video_inspect.py, ffmpeg/ffprobe 8.0.1,
mediainfo 26.01, and scenedetect to produce media/{video_id}/report.json + thumb.jpg.
"""

import json
import os
import subprocess
import sys
from pathlib import Path
from typing import List, Optional

import asyncpg
import redis.asyncio as aioredis
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

MEDIA_ROOT = Path(os.getenv("MEDIA_ROOT", "/home/ubuntu/platforma/media")).resolve()
INSPECT_SCRIPT = Path(os.getenv("VIDEO_INSPECT_SCRIPT", "/home/ubuntu/platforma/video_inspect.py")).resolve()
DATABASE_URL = os.getenv("DATABASE_URL", "")
REDIS_URL = os.getenv("REDIS_URL", "redis://127.0.0.1:6379/0")

app = FastAPI(title="GIO.S Media & Analytics Worker", version="1.0.0")


class InspectRequest(BaseModel):
    video_id: str
    source_path: str


class HeatmapUpdate(BaseModel):
    video_id: str


@app.on_event("startup")
async def startup() -> None:
    if DATABASE_URL:
        app.state.pg = await asyncpg.create_pool(DATABASE_URL, min_size=2, max_size=10)
    else:
        app.state.pg = None
    app.state.redis = aioredis.from_url(REDIS_URL, decode_responses=True)


@app.on_event("shutdown")
async def shutdown() -> None:
    if app.state.pg:
        await app.state.pg.close()
    await app.state.redis.aclose()


@app.get("/healthz")
async def healthz():
    return {"status": "ok", "media_root": str(MEDIA_ROOT)}


@app.post("/worker/inspect")
async def inspect_video(req: InspectRequest):
    if not req.video_id.replace("-", "").isalnum():
        raise HTTPException(status_code=400, detail="invalid video_id")

    video_dir = (MEDIA_ROOT / req.video_id).resolve()
    if not str(video_dir).startswith(str(MEDIA_ROOT) + os.sep):
        raise HTTPException(status_code=400, detail="path confinement error")
    video_dir.mkdir(parents=True, exist_ok=True)

    # Invoke /home/ubuntu/platforma/video_inspect.py cleanly without shell=True
    proc = subprocess.run(
        [sys.executable, str(INSPECT_SCRIPT), "--video-id", req.video_id, "--input", req.source_path, "--out-dir", str(video_dir)],
        capture_output=True,
        text=True,
        timeout=180,
    )
    if proc.returncode != 0:
        raise HTTPException(status_code=500, detail=f"video_inspect.py failed: {proc.stderr[:400]}")

    report_path = video_dir / "report.json"
    thumb_path = video_dir / "thumb.jpg"
    if not report_path.exists():
        raise HTTPException(status_code=500, detail="report.json not generated")

    report = json.loads(report_path.read_text(encoding="utf-8"))
    duration = float(report.get("duration_sec", 30.0))

    if app.state.pg:
        await app.state.pg.execute(
            """
            UPDATE videos
               SET duration_sec = $1,
                   thumb_url = $2,
                   inspect_report = $3::jsonb,
                   status = 'published'
             WHERE video_id = $4::uuid
            """,
            duration,
            f"/media/{req.video_id}/thumb.jpg" if thumb_path.exists() else "",
            json.dumps(report),
            req.video_id,
        )

    return {"video_id": req.video_id, "report": report, "thumb_exists": thumb_path.exists()}


@app.post("/worker/recalculate-most-replayed")
async def recalculate_most_replayed(payload: HeatmapUpdate):
    if not app.state.pg:
        raise HTTPException(status_code=503, detail="postgres pool not configured")

    row = await app.state.pg.fetchrow(
        "SELECT duration_sec FROM videos WHERE video_id = $1::uuid", payload.video_id
    )
    if not row:
        raise HTTPException(status_code=404, detail="video not found")

    duration = float(row["duration_sec"] or 30.0)
    buckets: List[int] = [0] * 20

    rows = await app.state.pg.fetch(
        """
        SELECT replayed_bucket, COUNT(*) AS hits
          FROM video_views
         WHERE video_id = $1::uuid AND replayed_bucket BETWEEN 0 AND 19
         GROUP BY replayed_bucket
        """,
        payload.video_id,
    )
    for r in rows:
        buckets[int(r["replayed_bucket"])] = int(r["hits"])

    max_idx = max(range(len(buckets)), key=lambda i: buckets[i])
    bucket_len = duration / 20.0
    peak_start = round(max_idx * bucket_len, 2)
    peak_end = round((max_idx + 1) * bucket_len, 2)

    await app.state.pg.execute(
        """
        UPDATE videos
           SET heatmap_buckets = $1::jsonb,
               most_replayed_start_sec = $2,
               most_replayed_end_sec = $3
         WHERE video_id = $4::uuid
        """,
        json.dumps(buckets),
        peak_start,
        peak_end,
        payload.video_id,
    )
    return {
        "video_id": payload.video_id,
        "most_replayed_start_sec": peak_start,
        "most_replayed_end_sec": peak_end,
        "heatmap_buckets": buckets,
    }
