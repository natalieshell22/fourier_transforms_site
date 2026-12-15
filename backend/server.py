"""Localhost API & static server for Fourier Drawing Lab."""

from __future__ import annotations

import asyncio
import os
from pathlib import Path

from aiohttp import web

from neural_edge import extract_neural_outline

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT_DIR / "dist"


@web.middleware
async def cors_middleware(request: web.Request, handler):
    if request.method == "OPTIONS":
        resp = web.Response(status=204)
    else:
        resp = await handler(request)
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return resp


async def handle_health(_request: web.Request) -> web.Response:
    return web.json_response({"status": "ok", "engine": "MultiScaleEdgeCNN-PyTorch"})


async def handle_extract_outline(request: web.Request) -> web.Response:
    try:
        payload = await request.json()
    except Exception:
        return web.json_response({"error": "Invalid JSON payload"}, status=400)

    image_url = payload.get("image")
    if not isinstance(image_url, str) or not image_url:
        return web.json_response({"error": "Missing 'image' base64 data URL"}, status=400)

    sensitivity = float(payload.get("sensitivity", 0.5))
    portrait_focus = bool(payload.get("portraitFocus", True))
    num_samples = int(payload.get("numSamples", 512))
    num_samples = max(128, min(1024, num_samples))

    try:
        result = await asyncio.to_thread(
            extract_neural_outline,
            image_url,
            sensitivity,
            portrait_focus,
            num_samples,
        )
        return web.json_response(result)
    except Exception as exc:
        return web.json_response({"error": f"Edge extraction failed: {exc}"}, status=500)


async def handle_spa_fallback(request: web.Request) -> web.Response:
    rel_path = request.match_info.get("tail", "")
    candidate = (DIST_DIR / rel_path).resolve()
    if rel_path and candidate.is_file() and str(candidate).startswith(str(DIST_DIR.resolve())):
        return web.FileResponse(candidate)
    index_file = DIST_DIR / "index.html"
    if index_file.is_file():
        return web.FileResponse(index_file)
    return web.Response(
        text="Frontend not built yet. Run `npm run build` or open Vite dev server.",
        status=404,
    )


def create_app() -> web.Application:
    app = web.Application(client_max_size=25 * 1024 * 1024, middlewares=[cors_middleware])
    app.router.add_get("/api/health", handle_health)
    app.router.add_post("/api/extract-outline", handle_extract_outline)
    if DIST_DIR.is_dir():
        app.router.add_get("/", handle_spa_fallback)
        app.router.add_get("/{tail:.*}", handle_spa_fallback)
    return app


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8765"))
    print(f"Starting Fourier Drawing Lab server at http://localhost:{port}")
    web.run_app(create_app(), host="127.0.0.1", port=port)
