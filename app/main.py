from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .api import router
from .db import get_db

app = FastAPI(title="FeedbackAI Insight")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

get_db()  # initialise schema
app.include_router(router)

DIST = Path(__file__).resolve().parent.parent / "client" / "dist"


@app.get("/{full_path:path}")
def spa(full_path: str):
    """Serve the built React SPA; fall back to index.html for client routes."""
    if full_path.startswith("api"):
        raise HTTPException(404, "Not found")
    candidate = DIST / full_path
    if full_path and candidate.is_file():
        return FileResponse(candidate)
    index = DIST / "index.html"
    if index.is_file():
        return FileResponse(index)
    return {"message": "FeedbackAI Insight API. Build the client with `npm run build`."}
