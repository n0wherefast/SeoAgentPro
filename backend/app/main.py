import logging
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

# Make `app.*` importable whether uvicorn is started from backend/ or from the repo root
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from dotenv import load_dotenv

# Load backend/.env BEFORE importing modules that read API keys
load_dotenv(backend_dir / ".env")

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("seo_agent")

from fastapi import FastAPI  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from slowapi import Limiter, _rate_limit_exceeded_handler  # noqa: E402
from slowapi.errors import RateLimitExceeded  # noqa: E402
from slowapi.middleware import SlowAPIMiddleware  # noqa: E402
from slowapi.util import get_remote_address  # noqa: E402

from app.core.llm_factory import get_current_provider_info  # noqa: E402
from app.core.vector_store import active_embedder, embeddings_available  # noqa: E402
from app.routes.chat import router as chat_router  # noqa: E402
from app.routes.graph_scan import router as graph_scan_router  # noqa: E402
from app.routes.llm_config import router as llm_config_router  # noqa: E402
from app.routes.scan import router as scan_router  # noqa: E402
from app.routes.scan_full import router as scan_full_router  # noqa: E402

APP_VERSION = "1.1.0"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Index the SEO knowledge base on startup (idempotent; works with any provider)."""
    try:
        from app.core.knowledge_indexer import index_knowledge_base
        count = index_knowledge_base()
        logger.info("Knowledge base ready: %d documents", count)
    except Exception as e:
        logger.warning("Knowledge base indexing skipped: %s", e)
    try:
        from app.core import storage
        from app.modules.chat_agent import CHAT_RETENTION_DAYS
        removed = storage.chat_prune(CHAT_RETENTION_DAYS)
        if removed:
            logger.info("Chat history: removed %d old messages", removed)
    except Exception as e:
        logger.warning("Chat history pruning skipped: %s", e)
    yield


# Rate limiter — default_limits are enforced through SlowAPIMiddleware
_rate_limit = os.getenv("RATE_LIMIT_PER_MINUTE", "30").strip() or "30"
limiter = Limiter(key_func=get_remote_address, default_limits=[f"{_rate_limit}/minute"])

app = FastAPI(
    title="SEO Agent Pro - Backend",
    version=APP_VERSION,
    description="AI-powered SEO audit platform with RAG and AI Chat",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# CORS (added last → outermost, so even 429 responses carry CORS headers)
_cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _cors_origins if o.strip()],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-API-Key"],
)

app.include_router(scan_router, prefix="/api")
app.include_router(scan_full_router, prefix="/api")
app.include_router(graph_scan_router, prefix="/api")
app.include_router(chat_router, prefix="/api")
app.include_router(llm_config_router, prefix="/api")


@app.get("/api/health")
@limiter.exempt
async def health():
    """Detailed health check endpoint."""
    try:
        from app.core.vector_store import get_chroma_client
        collections = get_chroma_client().list_collections()
        rag_status = f"ok ({len(collections)} collections)"
    except Exception:
        rag_status = "unavailable"

    llm_info = get_current_provider_info()
    return {
        "status": "ok",
        "version": APP_VERSION,
        "llm_provider": llm_info["current_provider"],
        "llm_model": llm_info["current_model"],
        "llm_configured": llm_info["providers"][llm_info["current_provider"]]["configured"],
        "providers_configured": {pid: p["configured"] for pid, p in llm_info["providers"].items()},
        "embeddings_available": embeddings_available(),
        "embeddings_provider": active_embedder(),
        "tavily_configured": bool(os.getenv("TAVILY_API_KEY")),
        "pagespeed_configured": llm_info.get("services", {}).get("pagespeed", {}).get("has_key", False),
        "rag_status": rag_status,
    }
