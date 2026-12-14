"""
Excel Data Cleaner - FastAPI Backend
"""

import json
import os
from pathlib import Path

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from dotenv import load_dotenv

from app.api import (
    abk_mutation_simulations,
    auth,
    candidate_preparation,
    chat,
    cleaning,
    dataset,
    feedback,
    flight_estimate,
    fragment_petikan,
    insights,
    insights_beta,
    menu_access,
    mpk_documents,
    mutation_analysis,
    pelantikan_agenda,
    performance_kinerja,
    plt_plh,
    pdf_summary,
    stored_datasets,
    templates,
    unit_standards,
    upload,
)
from app.history_db import init_history_db


load_dotenv(Path(__file__).resolve().parent / ".env")
load_dotenv(Path(__file__).resolve().parents[1] / ".env")


def _load_config() -> dict:
    config_path = Path(__file__).resolve().parents[1] / "config.json"
    if config_path.exists():
        with config_path.open("r", encoding="utf-8") as handle:
            return json.load(handle)
    return {}


CONFIG = _load_config()


def _get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if raw:
        origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    else:
        configured = CONFIG.get("cors_origins", [])
        origins = [origin.strip() for origin in configured if origin.strip()]

    for local_origin in (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ):
        if local_origin not in origins:
            origins.append(local_origin)
    return origins


HOST = os.getenv("APP_HOST", "0.0.0.0")
PORT = int(os.getenv("APP_PORT", str(CONFIG.get("backend_port", 8000))))
CORS_ORIGINS = _get_cors_origins()

app = FastAPI(
    title="Excel Data Cleaner API",
    description="Upload, clean, and export Excel/CSV datasets",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "Content-Disposition",
        "X-Fragment-Count",
        "X-Skipped-Name-Count",
        "X-Ignored-Page-Count",
        "X-Leftover-Page-Count",
        "X-Template-Slot",
        "X-Template-Source",
        "X-Template-Validation-Status",
        "X-Template-Slide-Or-Page-Count",
    ],
)
# The performance dashboard is a large JSON payload (thousands of unit nodes).
# Compressing responses above 1 KB cuts intranet transfer time substantially.
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.on_event("startup")
def startup() -> None:
    init_history_db()


app.include_router(auth.router)
app.include_router(
    auth.admin_router,
    dependencies=[Depends(menu_access.require_menu_access("admin"))],
)
app.include_router(menu_access.router)
app.include_router(mpk_documents.router)
app.include_router(chat.router)
app.include_router(feedback.router)
app.include_router(fragment_petikan.router)
app.include_router(candidate_preparation.router)
app.include_router(mutation_analysis.router)
app.include_router(upload.router, tags=["upload"])
app.include_router(cleaning.router)
app.include_router(dataset.router)
app.include_router(insights.router)
app.include_router(insights_beta.router)
app.include_router(flight_estimate.router)
app.include_router(abk_mutation_simulations.router)
app.include_router(pelantikan_agenda.router)
app.include_router(performance_kinerja.router)
app.include_router(plt_plh.router)
app.include_router(stored_datasets.router)
app.include_router(templates.router)
app.include_router(unit_standards.router)
app.include_router(pdf_summary.router)


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}


@app.get("/games/snake", tags=["games"])
def snake_game():
    game_path = Path(__file__).resolve().parent / "app" / "Games" / "snake.html"
    return FileResponse(game_path, media_type="text/html")