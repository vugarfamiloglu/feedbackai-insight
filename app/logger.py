import json

from .db import get_db, write_lock


def log(level, source, message, meta=None):
    try:
        with write_lock:
            db = get_db()
            db.execute("INSERT INTO logs(level, source, message, meta) VALUES(?,?,?,?)",
                       (level, source, message, json.dumps(meta) if meta else None))
            db.commit()
    except Exception:
        pass
