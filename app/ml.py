"""Optional ML upgrades.

The built-in analyzer (app/analyzer.py) handles everything with no dependencies.
When NLTK and/or TensorFlow are installed they can sharpen the results — this
module exposes the integration points and reports what's available so the UI
can show whether the neural model is active.
"""
import os


def ml_status():
    return {
        "nltk": _module_present("nltk"),
        "tensorflow": _module_present("tensorflow"),
        "model_loaded": bool(os.environ.get("SENTIMENT_MODEL_PATH")) and _module_present("tensorflow"),
        "engine": "tensorflow" if (os.environ.get("SENTIMENT_MODEL_PATH") and _module_present("tensorflow")) else "lexicon",
    }


def _module_present(name):
    try:
        __import__(name)
        return True
    except Exception:
        return False


def nltk_keywords(text, top=6):
    """Keyword extraction via NLTK (POS-filtered). Falls back to None if absent."""
    try:
        import nltk
        from nltk import pos_tag, word_tokenize
        from nltk.corpus import stopwords
    except Exception:
        return None
    try:
        tokens = [w.lower() for w in word_tokenize(text) if w.isalpha()]
        stops = set(stopwords.words("english"))
        tagged = pos_tag(tokens)
        nouns = [w for w, t in tagged if t.startswith("NN") and w not in stops and len(w) > 2]
        from collections import Counter
        mx = max(Counter(nouns).values()) if nouns else 1
        return [{"word": w, "weight": round(c / mx, 2)} for w, c in Counter(nouns).most_common(top)]
    except Exception:
        return None


def tf_sentiment(text):
    """Neural sentiment via a TensorFlow/Keras model at SENTIMENT_MODEL_PATH.
    Returns a 0–1 score, or None when TF / the model is unavailable."""
    path = os.environ.get("SENTIMENT_MODEL_PATH")
    if not path:
        return None
    try:
        import tensorflow as tf  # noqa
        model = tf.keras.models.load_model(path)
        # A real pipeline would vectorise `text` to match the model's input.
        score = float(model.predict([text])[0][0])
        return max(0.0, min(1.0, score))
    except Exception:
        return None
