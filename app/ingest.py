import json

from .analyzer import analyze
from .db import get_db, get_setting, write_lock
from .logger import log
from .ml import nltk_keywords, tf_sentiment


def ingest_feedback(text, source="web_form", author=None, language=None):
    """Analyse one piece of feedback, store it, and raise an alert if negative."""
    a = analyze(text, language)

    # Optional ML upgrades layered on top of the built-in analyzer.
    tf_score = tf_sentiment(text)
    if tf_score is not None:
        a["score"] = round(tf_score, 3)
        a["label"] = "negative" if tf_score < 0.4 else ("positive" if tf_score > 0.6 else "neutral")
    nk = nltk_keywords(text)
    if nk:
        a["keywords"] = nk

    with write_lock:
        db = get_db()
        cur = db.execute(
            """INSERT INTO feedback(source,author,language,text,sentiment_score,sentiment_label,category,keywords)
               VALUES(?,?,?,?,?,?,?,?)""",
            (source, author, a["language"], text, a["score"], a["label"], a["category"], json.dumps(a["keywords"])),
        )
        fid = cur.lastrowid
        db.commit()

    threshold = float(get_setting("alert_threshold", "0.3"))
    raised = False
    if a["score"] < threshold:
        with write_lock:
            db = get_db()
            db.execute("INSERT INTO alerts(feedback_id,message,score,threshold) VALUES(?,?,?,?)",
                       (fid, f"Negative feedback (score {a['score']:.2f}) from {source}", a["score"], threshold))
            db.commit()
        log("warn", "alerts", f"Negative-sentiment alert: score {a['score']:.2f} < {threshold}", {"feedback": fid})
        raised = True

    log("info", "ingest", f"Feedback from {source} analysed → {a['label']}", {"id": fid, "lang": a["language"]})
    return {"id": fid, **a, "alert": raised}
