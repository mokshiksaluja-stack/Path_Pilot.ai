from contextlib import asynccontextmanager
from datetime import datetime
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import adapt_router, notes_router, roadmap_router
from app.config.settings import get_settings
from app.services.redis_cache import close_redis_client, init_redis_client
from app.providers import get_provider_router

# Configure root logger
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ai-orchestrator")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for FastAPI.
    Handles startup (Redis connection pooling) and shutdown (connection teardown).
    """
    logger.info("🚀 Starting PathPilot AI Orchestrator Service...")
    settings = get_settings()
    provider_status = get_provider_router().status()
    logger.info(
        "Configuration: PORT=%d, PROVIDERS=%s, CONFIGURED=%s, ENV=%s",
        settings.PORT,
        provider_status["order"],
        provider_status["configured"],
        settings.ENVIRONMENT,
    )

    # Initialize async Redis client pool
    await init_redis_client()

    yield

    # Clean up Redis connection pool
    logger.info("🛑 Shutting down PathPilot AI Orchestrator Service...")
    await close_redis_client()


settings = get_settings()

app = FastAPI(
    title="PathPilot AI Orchestrator Service",
    description="Multi-Agent LangGraph State Machine for Personalized Learning Curriculum Generation",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS Middleware Policy
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.CORS_ORIGIN],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health Check Probe
@app.get("/health", tags=["Monitoring"])
async def health_check():
    """
    Health probe checking service status, model configuration, and Redis broker connectivity.
    """
    from app.services.redis_cache import _redis_client
    redis_status = "CONNECTED" if _redis_client is not None else "DISCONNECTED"

    provider_status = get_provider_router().status()
    return {
        "service": "ai-orchestrator-service",
        "status": "HEALTHY" if provider_status["configured"] else "DEGRADED",
        "model": settings.GEMINI_MODEL,
        "aiProviders": provider_status,
        "redis": redis_status,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


# Mount API v1 Routers
app.include_router(roadmap_router, prefix="/ai/v1")
app.include_router(adapt_router, prefix="/ai/v1")
app.include_router(notes_router, prefix="/ai/v1")


@app.get("/", tags=["Root"])
async def root():
    return {
        "service": "PathPilot AI Orchestrator Service",
        "version": "1.0.0",
        "docs_url": "/docs",
        "health_url": "/health",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=settings.PORT)
