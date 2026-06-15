import json
import random
from collections import Counter, defaultdict
from datetime import datetime, timedelta

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .analyzer import analyze
from .db import get_db, get_setting, set_setting, write_lock
from .ingest import ingest_feedback
from .ml import ml_status
from .logger import log

router = APIRouter(prefix="/api")


class AnalyzeIn(BaseModel):
    text: str
    language: str | None = None


class IngestIn(BaseModel):
    text: str
    source: str = "web_form"
    author: str | None = None
    language: str | None = None


class SettingsIn(BaseModel):
    alert_threshold: float


class SimulateIn(BaseModel):
    count: int = 8


def _fb_to_dict(row):
    d = dict(row)
    d["keywords"] = json.loads(d.get("keywords") or "[]")
    return d


@router.get("/health")
def health():
    db = get_db()
    return {"ok": True, "ml": ml_status(), "feedback": db.execute("SELECT COUNT(*) n FROM feedback").fetchone()["n"]}


@router.post("/analyze")
def analyze_text(body: AnalyzeIn):
    if not body.text.strip():
        raise HTTPException(400, "text required")
    return analyze(body.text, body.language)


@router.post("/ingest")
def ingest(body: IngestIn):
    if not body.text.strip():
        raise HTTPException(400, "text required")
    return ingest_feedback(body.text, body.source, body.author, body.language)


@router.get("/feedback")
def list_feedback(label: str = "all", category: str = "all", language: str = "all",
                  source: str = "all", q: str = "", limit: int = 200):
    where, params = [], []
    if label != "all": where.append("sentiment_label=?"); params.append(label)
    if category != "all": where.append("category=?"); params.append(category)
    if language != "all": where.append("language=?"); params.append(language)
    if source != "all": where.append("source=?"); params.append(source)
    if q: where.append("text LIKE ?"); params.append(f"%{q}%")
    sql = "SELECT * FROM feedback"
    if where: sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY created_at DESC, id DESC LIMIT ?"
    params.append(limit)
    return [_fb_to_dict(r) for r in get_db().execute(sql, params).fetchall()]


@router.delete("/feedback/{fid}")
def delete_feedback(fid: int):
    with write_lock:
        db = get_db()
        db.execute("DELETE FROM feedback WHERE id=?", (fid,))
        db.commit()
    return {"ok": True}


@router.get("/dashboard")
def dashboard():
    db = get_db()
    one = lambda sql, *p: db.execute(sql, p).fetchone()[0]
    total = one("SELECT COUNT(*) FROM feedback")
    dist = {lbl: one("SELECT COUNT(*) FROM feedback WHERE sentiment_label=?", lbl) for lbl in ("positive", "neutral", "negative")}
    avg = db.execute("SELECT COALESCE(AVG(sentiment_score),0) v FROM feedback").fetchone()["v"]

    # 14-day sentiment trend
    trend = []
    for i in range(13, -1, -1):
        day = (datetime.utcnow() - timedelta(days=i)).strftime("%Y-%m-%d")
        row = db.execute("SELECT AVG(sentiment_score) a, COUNT(*) c FROM feedback WHERE date(created_at)=?", (day,)).fetchone()
        trend.append({"date": day, "label": day[5:], "score": round(row["a"], 3) if row["a"] is not None else None, "count": row["c"]})

    # top keywords aggregated across recent feedback
    kw = Counter()
    for r in db.execute("SELECT keywords FROM feedback ORDER BY id DESC LIMIT 500").fetchall():
        for k in json.loads(r["keywords"] or "[]"):
            kw[k["word"]] += k.get("weight", 1)
    top_keywords = [{"word": w, "weight": round(v, 2)} for w, v in kw.most_common(14)]

    cats = [{"category": r["category"], "count": r["c"]} for r in db.execute("SELECT category, COUNT(*) c FROM feedback GROUP BY category ORDER BY c DESC").fetchall()]
    sources = [{"source": r["source"], "count": r["c"]} for r in db.execute("SELECT source, COUNT(*) c FROM feedback GROUP BY source ORDER BY c DESC").fetchall()]
    langs = [{"language": r["language"], "count": r["c"]} for r in db.execute("SELECT language, COUNT(*) c FROM feedback GROUP BY language").fetchall()]

    recent_neg = [_fb_to_dict(r) for r in db.execute("SELECT * FROM feedback WHERE sentiment_label='negative' ORDER BY id DESC LIMIT 6").fetchall()]

    return {
        "kpis": {
            "total": total, "avg_score": round(avg, 3),
            "positive": dist["positive"], "neutral": dist["neutral"], "negative": dist["negative"],
            "alerts_open": one("SELECT COUNT(*) FROM alerts WHERE acknowledged=0"),
            "languages": len(langs),
            "neg_pct": round(dist["negative"] / total * 100) if total else 0,
        },
        "trend": trend, "distribution": dist, "top_keywords": top_keywords,
        "categories": cats, "sources": sources, "languages": langs, "recent_negative": recent_neg,
    }


@router.get("/alerts")
def list_alerts(ack: str = "open"):
    db = get_db()
    cond = "WHERE a.acknowledged=0" if ack == "open" else ("WHERE a.acknowledged=1" if ack == "done" else "")
    rows = db.execute(f"""SELECT a.*, f.text, f.source, f.language, f.category, f.author
                          FROM alerts a JOIN feedback f ON f.id=a.feedback_id {cond}
                          ORDER BY a.created_at DESC, a.id DESC LIMIT 200""").fetchall()
    return [dict(r) for r in rows]


@router.post("/alerts/{aid}/ack")
def ack_alert(aid: int):
    with write_lock:
        db = get_db()
        db.execute("UPDATE alerts SET acknowledged=1 WHERE id=?", (aid,))
        db.commit()
    return {"ok": True}


@router.get("/logs")
def list_logs(level: str = "all"):
    db = get_db()
    rows = (db.execute("SELECT * FROM logs WHERE level=? ORDER BY id DESC LIMIT 300", (level,)).fetchall()
            if level != "all" else db.execute("SELECT * FROM logs ORDER BY id DESC LIMIT 300").fetchall())
    counts = {lv: db.execute("SELECT COUNT(*) n FROM logs WHERE level=?", (lv,)).fetchone()["n"] for lv in ("info", "warn", "error", "debug")}
    return {"rows": [dict(r) for r in rows], "counts": counts}


@router.get("/settings")
def get_settings():
    return {"alert_threshold": float(get_setting("alert_threshold", "0.3")), "ml": ml_status()}


@router.put("/settings")
def update_settings(body: SettingsIn):
    t = max(0.0, min(1.0, body.alert_threshold))
    set_setting("alert_threshold", t)
    log("info", "settings", f"Alert threshold set to {t}")
    return {"alert_threshold": t}


SAMPLES = {
    "en": [("Absolutely love the new app, it's fast and the quality is great!", "positive"),
           ("Terrible support, my issue was ignored and the refund never came.", "negative"),
           ("The price is a bit high but the service is reliable.", "neutral"),
           ("Delivery was slow and the product arrived broken. Very disappointed.", "negative"),
           ("Great experience, friendly staff and easy checkout.", "positive")],
    "az": [("Tətbiq çox gözəldir, sürətli və keyfiyyətlidir, təşəkkür!", "positive"),
           ("Xidmət bərbad idi, dəstək kobud, qiymət baha. Narazıyam.", "negative"),
           ("Məhsul yaxşıdır amma çatdırılma gecikdi.", "neutral"),
           ("Çox pis, tətbiq daim problem verir və yavaşdır.", "negative")],
    "ru": [("Отличное приложение, быстро и качественно, рекомендую!", "positive"),
           ("Ужасный сервис, поддержка грубая, цена дорого. Недоволен.", "negative"),
           ("Доставка задержалась, но продукт хороший.", "neutral"),
           ("Постоянно баг и ошибка, очень медленно работает.", "negative")],
}
SOURCES = ["email", "web_form", "social_media"]


@router.post("/simulate")
def simulate(body: SimulateIn):
    out = []
    for _ in range(max(1, min(50, body.count))):
        lang = random.choice(["en", "az", "ru"])
        text, _hint = random.choice(SAMPLES[lang])
        out.append(ingest_feedback(text, source=random.choice(SOURCES), language=lang))
    return {"ingested": len(out), "alerts": sum(1 for x in out if x["alert"])}
