"""
Small persistent store (SQLite) in the per-user data directory:
- ai_cache:      LLM answers keyed by a hash of provider, model and prompt
- chat_messages: AI Chat conversation history (survives restarts, shared by workers)

Location: <user data dir>/seo_agent.db (APP_DATA_DIR overrides the directory).
"""

import logging
import sqlite3
import threading
import time
from contextlib import closing
from pathlib import Path
from typing import Optional

from app.core.llm_settings import user_data_dir

logger = logging.getLogger(__name__)

_lock = threading.Lock()
_initialised: set[str] = set()

_SCHEMA = """
CREATE TABLE IF NOT EXISTS ai_cache (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    created REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_chat_conv ON chat_messages (conversation_id, id);
"""


def db_path() -> Path:
    return user_data_dir() / "seo_agent.db"


def _connect() -> sqlite3.Connection:
    path = db_path()
    key = str(path)
    if key not in _initialised:
        path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(key, timeout=10)
    if key not in _initialised:
        with _lock:
            if key not in _initialised:
                conn.executescript(_SCHEMA)
                conn.execute("PRAGMA journal_mode=WAL")
                _initialised.add(key)
    return conn


# ── AI answer cache ──────────────────────────────────────────────────────────

MAX_CACHE_ENTRIES = 500


def cache_get(key: str, ttl_seconds: float) -> Optional[str]:
    try:
        with closing(_connect()) as conn:
            row = conn.execute("SELECT value, created FROM ai_cache WHERE key = ?", (key,)).fetchone()
    except sqlite3.Error as e:
        logger.warning("ai_cache read failed: %s", e)
        return None
    if not row or time.time() - row[1] > ttl_seconds:
        return None
    return row[0]


def cache_set(key: str, value: str) -> None:
    try:
        with closing(_connect()) as conn, conn:
            conn.execute(
                "INSERT OR REPLACE INTO ai_cache (key, value, created) VALUES (?, ?, ?)",
                (key, value, time.time()),
            )
            # keep the table bounded: drop the oldest entries
            conn.execute(
                "DELETE FROM ai_cache WHERE key NOT IN "
                "(SELECT key FROM ai_cache ORDER BY created DESC LIMIT ?)",
                (MAX_CACHE_ENTRIES,),
            )
    except sqlite3.Error as e:
        logger.warning("ai_cache write failed: %s", e)


def cache_clear() -> int:
    with closing(_connect()) as conn, conn:
        return conn.execute("DELETE FROM ai_cache").rowcount


# ── Chat history ─────────────────────────────────────────────────────────────

def chat_append(conversation_id: str, role: str, content: str, keep_last: int) -> None:
    with closing(_connect()) as conn, conn:
        conn.execute(
            "INSERT INTO chat_messages (conversation_id, role, content, created) VALUES (?, ?, ?, ?)",
            (conversation_id, role, content, time.time()),
        )
        conn.execute(
            "DELETE FROM chat_messages WHERE conversation_id = ? AND id NOT IN "
            "(SELECT id FROM chat_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT ?)",
            (conversation_id, conversation_id, keep_last),
        )


def chat_history(conversation_id: str, limit: int) -> list[dict]:
    with closing(_connect()) as conn:
        rows = conn.execute(
            "SELECT role, content FROM (SELECT id, role, content FROM chat_messages "
            "WHERE conversation_id = ? ORDER BY id DESC LIMIT ?) ORDER BY id",
            (conversation_id, limit),
        ).fetchall()
    return [{"role": r, "content": c} for r, c in rows]


def chat_clear(conversation_id: str) -> None:
    with closing(_connect()) as conn, conn:
        conn.execute("DELETE FROM chat_messages WHERE conversation_id = ?", (conversation_id,))


def chat_prune(max_age_days: float) -> int:
    """Drop conversations untouched for max_age_days (keeps the DB from growing forever)."""
    cutoff = time.time() - max_age_days * 86400
    with closing(_connect()) as conn, conn:
        return conn.execute(
            "DELETE FROM chat_messages WHERE conversation_id IN (SELECT conversation_id FROM chat_messages "
            "GROUP BY conversation_id HAVING MAX(created) < ?)",
            (cutoff,),
        ).rowcount
