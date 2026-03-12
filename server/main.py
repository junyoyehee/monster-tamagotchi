"""Monster Tamagotchi — Backend API Server."""

import asyncio
import json
import logging
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from sse_starlette.sse import EventSourceResponse
from pydantic import BaseModel

from config import CORS_ORIGIN, PORT, CACHE_DIR
from pipeline import run_pipeline, get_pipeline

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(title="Monster Tamagotchi API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[CORS_ORIGIN, "http://localhost:3001"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request/Response Models ──────────────────────


class GenerateRequest(BaseModel):
    mode: str = "text"  # "text" | "image" | "random"
    prompt: str = ""
    stage: int = 0
    stats: dict | None = None
    imageToken: str | None = None


class EvolveRequest(BaseModel):
    basePrompt: str
    targetStage: int
    stats: dict | None = None


# ── Health Check ─────────────────────────────────


@app.get("/api/health")
async def health_check():
    from llm_augment import is_available as llm_ok
    return {
        "status": "ok",
        "service": "monster-tamagotchi-api",
        "llm_augment": llm_ok(),
    }


# ── Monster Generation ───────────────────────────


@app.post("/api/monster/generate")
async def generate_monster(req: GenerateRequest):
    """Start a monster generation pipeline (generate → rig → animate)."""
    logger.info(f"Generate request: mode={req.mode}, stage={req.stage}, prompt={req.prompt[:50]}")

    pipeline_id = await run_pipeline(
        mode=req.mode,
        prompt=req.prompt,
        stage=req.stage,
        stats=req.stats,
        image_token=req.imageToken,
    )

    return {"pipelineId": pipeline_id}


# ── Evolution ────────────────────────────────────


@app.post("/api/monster/evolve")
async def evolve_monster(req: EvolveRequest):
    """Start an evolution pipeline (re-generate at new stage)."""
    logger.info(f"Evolve request: stage={req.targetStage}, prompt={req.basePrompt[:50]}")

    pipeline_id = await run_pipeline(
        mode="text",
        prompt=req.basePrompt,
        stage=req.targetStage,
        stats=req.stats,
        is_evolution=True,
    )

    return {"pipelineId": pipeline_id}


# ── Pipeline Status ──────────────────────────────


@app.get("/api/pipeline/{pipeline_id}")
async def get_pipeline_status(pipeline_id: str):
    """Get the current status of a generation pipeline."""
    state = get_pipeline(pipeline_id)
    if not state:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return state.to_dict()


# ── SSE Pipeline Stream ─────────────────────────


@app.get("/api/pipeline/{pipeline_id}/stream")
async def stream_pipeline(pipeline_id: str, request: Request):
    """Stream pipeline progress via Server-Sent Events."""
    state = get_pipeline(pipeline_id)
    if not state:
        raise HTTPException(status_code=404, detail="Pipeline not found")

    async def event_generator():
        last_data = ""
        while True:
            if await request.is_disconnected():
                break

            pipe = get_pipeline(pipeline_id)
            if not pipe:
                break

            data = json.dumps(pipe.to_dict())
            if data != last_data:
                last_data = data
                yield {"event": "progress", "data": data}

            if pipe.status in ("SUCCESS", "FAILED"):
                yield {"event": "done", "data": data}
                break

            await asyncio.sleep(1)

    return EventSourceResponse(event_generator())


# ── Model File Serving ───────────────────────────


@app.get("/api/model/{prefix}/{filename}")
async def serve_model(prefix: str, filename: str):
    """Serve a cached model file (GLB, etc.)."""
    file_path = CACHE_DIR / "models" / prefix / filename

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Model file not found")

    # Security: prevent path traversal
    try:
        file_path.resolve().relative_to(CACHE_DIR.resolve())
    except ValueError:
        raise HTTPException(status_code=403, detail="Access denied")

    media_type = "model/gltf-binary" if filename.endswith(".glb") else "application/octet-stream"

    return FileResponse(
        path=str(file_path),
        media_type=media_type,
        headers={"Cache-Control": "public, max-age=86400"},
    )


# ── Image Upload ─────────────────────────────────


@app.post("/api/upload")
async def upload_image(file: UploadFile = File(...)):
    """Upload an image for image-to-model generation."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image files are accepted")

    max_size = 10 * 1024 * 1024  # 10MB
    content = await file.read()
    if len(content) > max_size:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")

    # Save temporarily and upload to Tripo
    from pipeline import safe_tripo_client
    from config import TRIPO_API_KEY

    temp_path = CACHE_DIR / f"upload_{file.filename}"
    temp_path.write_bytes(content)

    try:
        async with safe_tripo_client(api_key=TRIPO_API_KEY) as client:
            result = await client.upload_file(str(temp_path))

        # Extract file_token from result
        file_token = None
        if isinstance(result, dict):
            file_token = result.get("file_token") or result.get("image_token")
            if not file_token and "object" in result:
                file_token = result

        return {"fileToken": file_token}
    finally:
        temp_path.unlink(missing_ok=True)


# ── Run ──────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)
