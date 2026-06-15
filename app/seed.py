"""Seed demo feedback spread over the last two weeks (multi-language)."""
import json
import random
from datetime import datetime, timedelta

from .analyzer import analyze
from .db import get_db, write_lock
from .logger import log

SAMPLES = {
    "en": ["Absolutely love the new app, it's fast and the quality is excellent!",
           "Terrible support, my issue was ignored and the refund never came.",
           "The price is a bit high but the service is reliable and helpful.",
           "Delivery was slow and the product arrived broken. Very disappointed.",
           "Great experience overall, friendly staff and an easy checkout.",
           "The app keeps crashing, full of bugs, worst update ever.",
           "Pretty good value, though the interface could be smoother.",
           "Amazing customer service, they solved my problem in minutes!",
           "Too expensive for what you get, not worth the subscription.",
           "Excellent quality product, highly recommend to everyone."],
    "az": ["Tətbiq çox gözəldir, sürətli və keyfiyyətlidir, təşəkkür edirəm!",
           "Xidmət bərbad idi, dəstək kobud, qiymət baha. Çox narazıyam.",
           "Məhsul yaxşıdır amma çatdırılma gecikdi.",
           "Çox pis, tətbiq daim problem verir və yavaşdır.",
           "Əla, işçilər çox kömək etdi və hər şey asan idi.",
           "Qiymət bahadır amma keyfiyyət mükəmməldir.",
           "Dəstək yaxşı deyil, şikayətimə cavab vermədilər."],
    "ru": ["Отличное приложение, быстро и качественно, рекомендую!",
           "Ужасный сервис, поддержка грубая, цена дорого. Недоволен.",
           "Доставка задержалась, но продукт хороший.",
           "Постоянно баг и ошибка, очень медленно работает, худшее обновление.",
           "Прекрасная поддержка, решили проблему за минуты, спасибо!",
           "Слишком дорого за такое качество, не стоит подписки.",
           "Удобно и быстро, но интерфейс можно улучшить."],
}
SOURCES = ["email", "web_form", "social_media"]
AUTHORS = ["Aysel", "Rashad", "Leyla", "Ivan", "Maria", "John", "Sara", "Murad", "Anna", "Tural", None]


def run_seed():
    db = get_db()
    with write_lock:
        for t in ("alerts", "feedback", "logs"):
            db.execute(f"DELETE FROM {t}")
        db.commit()

    threshold = 0.3
    n_alerts = 0
    for i in range(70):
        lang = random.choices(["en", "az", "ru"], weights=[5, 3, 3])[0]
        text = random.choice(SAMPLES[lang])
        a = analyze(text, lang)
        created = (datetime.utcnow() - timedelta(days=random.randint(0, 13),
                                                 hours=random.randint(0, 23), minutes=random.randint(0, 59)))
        with write_lock:
            cur = db.execute(
                """INSERT INTO feedback(source,author,language,text,sentiment_score,sentiment_label,category,keywords,created_at)
                   VALUES(?,?,?,?,?,?,?,?,?)""",
                (random.choice(SOURCES), random.choice(AUTHORS), a["language"], text,
                 a["score"], a["label"], a["category"], json.dumps(a["keywords"]),
                 created.strftime("%Y-%m-%d %H:%M:%S")))
            fid = cur.lastrowid
            if a["score"] < threshold:
                db.execute("INSERT INTO alerts(feedback_id,message,score,threshold,created_at) VALUES(?,?,?,?,?)",
                           (fid, f"Negative feedback (score {a['score']:.2f})", a["score"], threshold,
                            created.strftime("%Y-%m-%d %H:%M:%S")))
                n_alerts += 1
            db.commit()

    log("info", "system", "Seeded demo feedback dataset")
    print(f"Seeded 70 feedback items, {n_alerts} negative alerts.")


if __name__ == "__main__":
    run_seed()
