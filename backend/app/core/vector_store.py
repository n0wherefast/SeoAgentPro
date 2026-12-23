"""
Singleton Vector Store Manager
Manages the ChromaDB persistent client and the embedder (OpenAI / Google / local).
All modules should use get_vector_store() / get_embeddings() instead of creating new instances.
"""

import os
import logging
from typing import Optional
from pathlib import Path

import chromadb
from langchain_openai import OpenAIEmbeddings

from app.core import llm_settings

logger = logging.getLogger(__name__)

_chroma_client: Optional[chromadb.ClientAPI] = None

# Persistent storage directory (relative to backend/)
CHROMA_PERSIST_DIR = str(Path(__file__).resolve().parent.parent.parent / "chroma_data")


def get_chroma_client() -> chromadb.ClientAPI:
    """
    Get the singleton persistent ChromaDB client.
    Data is stored in backend/chroma_data/ for persistence across restarts.
    """
    global _chroma_client
    if _chroma_client is None:
        os.makedirs(CHROMA_PERSIST_DIR, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)
        logger.info("ChromaDB persistent client initialized at %s", CHROMA_PERSIST_DIR)
    return _chroma_client


# ── Embeddings ────────────────────────────────────────────────────────────────
# RAG/Chat must work with every LLM provider, but not all of them offer embeddings
# (Anthropic, OmniRoute, Ollama… do not, or not in a uniform way). So the embedder is
# chosen independently of the chat provider:
#   openai → text-embedding-3-small          (needs an OpenAI key)
#   google → gemini-embedding-001            (needs a Google key, OpenAI-compatible endpoint)
#   local  → offline hashing embeddings      (no key, no network, lexical quality)
# EMBEDDING_PROVIDER=auto|openai|google|local (default auto: openai > google > local).
# Vectors from different embedders are not comparable, so every embedder uses its own
# Chroma collections (the OpenAI ones keep the historical names).

GOOGLE_EMBED_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
EMBEDDER_IDS = ("openai", "google", "local")


class LocalHashEmbeddings:
    """
    Dependency-free, offline embeddings: hashed word (1-2 gram) + character (3-5 gram)
    TF vectors, L2-normalised. Not semantic, but good at matching shared terms
    ("canonical", "LCP", "sitemap"), which is what an SEO knowledge base needs.
    """

    WORD_FEATURES = 1024
    CHAR_FEATURES = 2048

    def __init__(self) -> None:
        from sklearn.feature_extraction.text import HashingVectorizer

        self._words = HashingVectorizer(
            n_features=self.WORD_FEATURES, analyzer="word", ngram_range=(1, 2),
            alternate_sign=False, norm="l2", lowercase=True,
        )
        self._chars = HashingVectorizer(
            n_features=self.CHAR_FEATURES, analyzer="char_wb", ngram_range=(3, 5),
            alternate_sign=False, norm="l2", lowercase=True,
        )

    def _encode(self, texts: list[str]) -> list[list[float]]:
        import numpy as np

        texts = [t or "" for t in texts]
        words = self._words.transform(texts).toarray()
        chars = self._chars.transform(texts).toarray()
        # weights chosen so the concatenation is again unit-length (0.6² + 0.8² = 1)
        both = np.hstack([words * 0.6, chars * 0.8])
        return both.astype(float).tolist()

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return self._encode(list(texts))

    def embed_query(self, text: str) -> list[float]:
        return self._encode([text])[0]


_embedders: dict[str, object] = {}
_embedder_fingerprints: dict[str, str] = {}


def active_embedder() -> str:
    """Which embedder is used right now ('openai' | 'google' | 'local')."""
    choice = os.getenv("EMBEDDING_PROVIDER", "auto").strip().lower()
    if choice in EMBEDDER_IDS:
        # An explicit choice that has no key falls back to local rather than breaking chat
        if choice == "local" or llm_settings.get_api_key(choice)[0]:
            return choice
        logger.warning("EMBEDDING_PROVIDER=%s ma manca la API key: uso gli embedding locali.", choice)
        return "local"
    for candidate in ("openai", "google"):
        if llm_settings.get_api_key(candidate)[0]:
            return candidate
    return "local"


def embeddings_available() -> bool:
    """Always True: with no cloud key the local embedder is used."""
    return True


def get_embeddings(embedder: str | None = None):
    """
    Return the embedder (LangChain-style: embed_documents / embed_query).
    Cached; recreated when the underlying key/URL changes.
    """
    embedder = embedder or active_embedder()
    if embedder == "local":
        if "local" not in _embedders:
            _embedders["local"] = LocalHashEmbeddings()
            logger.info("Local (offline) embeddings initialised")
        return _embedders["local"]

    api_key, _ = llm_settings.get_api_key(embedder)
    if not api_key:
        raise ValueError(f"Embedding {embedder}: manca la API key in Impostazioni.")
    fingerprint = llm_settings.fingerprint(embedder)
    if _embedders.get(embedder) is None or _embedder_fingerprints.get(embedder) != fingerprint:
        if embedder == "openai":
            model = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
            _embedders[embedder] = OpenAIEmbeddings(model=model, api_key=api_key, timeout=30, max_retries=1)
        else:  # google, through its OpenAI-compatible endpoint
            model = os.getenv("GOOGLE_EMBEDDING_MODEL", "gemini-embedding-001")
            _embedders[embedder] = OpenAIEmbeddings(
                model=model,
                api_key=api_key,
                base_url=GOOGLE_EMBED_URL,
                check_embedding_ctx_length=False,  # send raw strings, not OpenAI token ids
                timeout=30,
                max_retries=1,
            )
        _embedder_fingerprints[embedder] = fingerprint
        logger.info("%s embeddings initialised with model=%s", embedder, model)
    return _embedders[embedder]


def collection_name(base: str, embedder: str | None = None) -> str:
    """OpenAI keeps the historical collection names; other embedders get a suffix."""
    embedder = embedder or active_embedder()
    return base if embedder == "openai" else f"{base}__{embedder}"


def get_collection(name: str) -> chromadb.Collection:
    """
    Get or create the collection for `name` belonging to the active embedder
    (vectors of different embedders must never be mixed).
    """
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=collection_name(name),
        metadata={"hnsw:space": "cosine"},
    )
