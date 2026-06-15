# FeedbackAI Insight

**Customer Feedback & Sentiment Analysis Tool** — collect feedback from any source, score its **sentiment (0–1)**, extract **keywords**, classify it (product / service / pricing) and **auto-alert** on negative sentiment — across **Azerbaijani, English and Russian**. A **React** dashboard on a **Python / FastAPI** backend.

> Stack: **Python · FastAPI · React (Vite)** · multilingual NLP · optional **TensorFlow** & **NLTK**

---

## Highlights

| Area | What you get |
| --- | --- |
| **Multilingual analysis** | Auto-detects **AZ / EN / RU** and scores sentiment with a per-language lexicon (negation + intensifier aware), so a score of `0–1` works regardless of language. |
| **Keyword extraction** | Pulls the top keywords from each piece of feedback (stop-word filtered per language) and aggregates them into a dashboard cloud. |
| **Category classification** | Buckets feedback into **product / service / pricing / general** from a multilingual keyword model. |
| **Auto alerts** | Anything scoring below the **alert threshold** (default `0.3`) raises a negative-sentiment alert you can acknowledge. |
| **Feedback collector** | Ingest from **email, website forms and social media** via a single `POST /api/ingest` endpoint; a *simulate* button generates demo traffic. |
| **Live analyze** | Paste any text and instantly see the detected language, sentiment score, keywords and category. |
| **Dashboard** | KPIs, a 14-day **sentiment trend** (hover for daily score), distribution, **top-keyword cloud** and category breakdown. |
| **Polish** | A **hover-to-expand mini-rail sidebar** (pinnable), a **dark / light theme switcher**, **resizeable feedback table** and an in-app **system log monitor**. |

---

## The analysis engine

`app/analyzer.py` ships a dependency-free, multilingual analyzer so everything works offline:

- **Sentiment** — per-language positive/negative lexicons with negation handling (prefix *"not good"* / *"не хорошо"* **and** Azerbaijani postfix *"yaxşı deyil"*) and intensifiers, producing a smoothed `0–1` score.
- **Keywords** — tokenise → strip per-language stop-words → frequency-rank.
- **Category** — multilingual keyword matching.

It can be upgraded (`app/ml.py`) without touching the rest of the app:

- `pip install nltk` → POS-filtered keyword extraction.
- `pip install tensorflow` + a model at `SENTIMENT_MODEL_PATH` → neural sentiment scoring (the dashboard shows when the neural engine is active).

---

## Getting started

```bash
python -m venv venv
venv\Scripts\activate                 # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt

cd client && npm install && npm run build && cd ..   # build the React dashboard
python -m app.seed                                   # demo feedback (AZ/EN/RU, ~70 items)
uvicorn app.main:app --port 5050                     # http://localhost:5050
```

For client hot-reload during development run `uvicorn app.main:app --reload --port 5050` and `cd client && npm run dev` (Vite proxies `/api`).

### Key endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/analyze` | Analyse text without storing (live preview) |
| POST | `/api/ingest` | Ingest feedback from any source → analyse + store + alert |
| GET | `/api/feedback` | List/filter feedback (label, category, language, source, q) |
| GET | `/api/dashboard` | KPIs, trend, distribution, keywords, categories |
| GET / POST | `/api/alerts`, `/api/alerts/{id}/ack` | List / acknowledge alerts |
| GET / PUT | `/api/settings` | Read / update the alert threshold |
| POST | `/api/simulate` | Generate demo feedback |

---

## Architecture

```
FeedbackAI Insight/
├── app/                     # FastAPI backend
│   ├── main.py              # app + API mount + SPA serving
│   ├── analyzer.py          # multilingual sentiment / keywords / category
│   ├── ml.py                # optional NLTK + TensorFlow hooks
│   ├── ingest.py            # pipeline: analyse → store → alert
│   ├── api.py               # all REST endpoints
│   ├── db.py · logger.py · seed.py
└── client/                  # React SPA (Vite)
    └── src/
        ├── App.jsx          # shell: hover-expand mini-rail + topbar + router
        ├── components/      # TrendChart, BarChart, ResizableTable, Toaster…
        └── views/           # Dashboard, Feedback, Analyze, Alerts, Sources, Settings, Logs
```

The **analyzer/ML layer** is the only thing that scores text, so swapping the lexicon for a TensorFlow model changes nothing else.

## License

Apache License 2.0.
