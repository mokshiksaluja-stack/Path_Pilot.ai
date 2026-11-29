from app.api.v1.adapt_router import router as adapt_router
from app.api.v1.roadmap_router import router as roadmap_router
from app.api.v1.notes_router import router as notes_router

__all__ = ["roadmap_router", "adapt_router", "notes_router"]
