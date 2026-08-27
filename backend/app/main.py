from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import admin, courts, infra, insights, issues, loyalty, parking, users
from .config import settings
from .db.session import Base, SessionLocal, engine
from .seed.demo import seed_all


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_all(db)
    finally:
        db.close()
    yield


API_VERSION = "0.2.0"

app = FastAPI(
    title="Smart Žnjan API",
    description="Upravljanje područjem Žnjana — parking, sportski tereni, prijave, loyalty, rasvjeta, navodnjavanje.",
    version=API_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(parking.router)
app.include_router(courts.router)
app.include_router(issues.router)
app.include_router(loyalty.router)
app.include_router(infra.router)
app.include_router(admin.router)
app.include_router(insights.router)


@app.get("/")
def root() -> dict:
    return {"name": "Smart Žnjan API", "version": API_VERSION, "docs": "/docs"}


@app.get("/api/v1/health", tags=["meta"])
def health() -> dict:
    """Liveness + whether a real Claude key is configured (UI shows this)."""
    return {
        "status": "ok",
        "ai": settings.has_api_key,
        "model": settings.anthropic_model if settings.has_api_key else "offline-heuristika",
        "version": API_VERSION,
    }
