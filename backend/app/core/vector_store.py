"""
Singleton Vector Store Manager
Manages ChromaDB persistent client and OpenAI embeddings.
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
_embeddings_instance: Optional[OpenAIEmbeddings] = None
_embeddings_fingerprint: str = ""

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


def embeddings_available() -> bool:
    """True when an OpenAI key (Settings or .env) is available for embeddings."""
    return bool(llm_settings.get_api_key("openai")[0])


def get_embeddings() -> OpenAIEmbeddings:
    """
    OpenAI embeddings (text-embedding-3-small by default), always with OpenAI's own
    key, whichever provider is active for chat: switching embedding model would
    make the existing ChromaDB vectors unusable. Recreated if the key changes.
    """
    global _embeddings_instance, _embeddings_fingerprint
    api_key, _ = llm_settings.get_api_key("openai")
    if not api_key:
        raise ValueError(
            "Gli embedding per RAG/AI Chat richiedono una API key OpenAI: "
            "inseriscila in Impostazioni → OpenAI."
        )
    fingerprint = llm_settings.fingerprint("openai")
    if _embeddings_instance is None or fingerprint != _embeddings_fingerprint:
        model = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
        _embeddings_instance = OpenAIEmbeddings(model=model, api_key=api_key)
        _embeddings_fingerprint = fingerprint
        logger.info("OpenAI Embeddings initialized with model=%s", model)
    return _embeddings_instance


def get_collection(name: str) -> chromadb.Collection:
    """
    Get or create a named ChromaDB collection.
    """
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=name,
        metadata={"hnsw:space": "cosine"},
    )
