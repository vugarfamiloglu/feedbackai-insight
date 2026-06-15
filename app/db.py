import os
import sqlite3
import threading
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DB_PATH = os.environ.get("DATABASE_PATH", str(DATA_DIR / "feedback.db"))

_conn = None
write_lock = threading.Lock()


def get_db():
    global _conn
    if _conn:
        return _conn
    DATA_DIR.mkdir(exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.executescript(SCHEMA)
    _conn = conn
    _seed_settings(conn)
    return conn


def _seed_settings(conn):
    with write_lock:
        for k, v in {"alert_threshold": "0.3", "languages": "az,en,ru"}.items():
            conn.execute("INSERT OR IGNORE INTO settings(key, value) VALUES(?, ?)", (k, v))
        conn.commit()


def get_setting(key, default=None):
    row = get_db().execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
    return row["value"] if row else default


def set_setting(key, value):
    with write_lock:
        db = get_db()
        db.execute("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (key, str(value)))
        db.commit()


SCHEMA = """
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT DEFAULT 'web_form',
  author TEXT,
  language TEXT DEFAULT 'en',
  text TEXT NOT NULL,
  sentiment_score REAL,
  sentiment_label TEXT,
  category TEXT DEFAULT 'general',
  keywords TEXT,            -- JSON array of {word, weight}
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_fb_created ON feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_fb_label ON feedback(sentiment_label);

CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  feedback_id INTEGER REFERENCES feedback(id) ON DELETE CASCADE,
  message TEXT,
  score REAL,
  threshold REAL,
  acknowledged INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT DEFAULT 'info',
  source TEXT,
  message TEXT,
  meta TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_logs_created ON logs(created_at);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
"""
