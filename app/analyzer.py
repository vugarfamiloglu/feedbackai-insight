"""Multi-language feedback analysis: language detection, sentiment scoring,
keyword extraction and category classification.

This is the built-in analyzer (pure Python, no heavy deps) so the app works
offline. app/ml.py can upgrade tokenisation/keywords with NLTK and sentiment
with a TensorFlow model when those packages are installed.
"""
import math
import re
from collections import Counter

# ── Sentiment lexicons (AZ / EN / RU) ───────────────────────────────────────
POS = {
    "en": {"good", "great", "excellent", "amazing", "love", "loved", "perfect", "awesome", "happy",
           "fast", "helpful", "friendly", "easy", "best", "wonderful", "fantastic", "smooth", "reliable",
           "recommend", "satisfied", "nice", "quality", "brilliant", "outstanding", "impressed", "pleasant"},
    "az": {"yaxşı", "əla", "möhtəşəm", "sevdim", "mükəmməl", "gözəl", "sürətli", "kömək", "rahat",
           "ən", "təşəkkür", "razıyam", "keyfiyyətli", "tövsiyə", "məmnun", "faydalı", "asan", "sağ olun"},
    "ru": {"хорошо", "отлично", "прекрасно", "люблю", "идеально", "быстро", "удобно", "лучший",
           "спасибо", "доволен", "довольна", "качественно", "рекомендую", "приятно", "замечательно", "супер"},
}
NEG = {
    "en": {"bad", "terrible", "awful", "hate", "hated", "worst", "slow", "poor", "broken", "disappointed",
           "useless", "rude", "expensive", "crash", "bug", "buggy", "horrible", "angry", "frustrated",
           "unreliable", "difficult", "annoying", "fail", "failed", "refund", "complaint", "wrong", "delay"},
    "az": {"pis", "dəhşətli", "bərbad", "nifrət", "yavaş", "zəif", "sınıб", "məyus", "faydasız",
           "kobud", "baha", "problem", "səhv", "qəzəbli", "çətin", "narazı", "gecikmə", "şikayət"},
    "ru": {"плохо", "ужасно", "отвратительно", "ненавижу", "худший", "медленно", "слабо", "сломан",
           "разочарован", "бесполезно", "грубо", "дорого", "ошибка", "баг", "проблема", "злой",
           "сложно", "недоволен", "задержка", "жалоба", "отстой"},
}
NEGATIONS = {"en": {"not", "no", "never", "don't", "didn't", "isn't", "wasn't", "can't", "won't"},
             "az": {"deyil", "yox", "heç", "olmadı", "olmur"},
             "ru": {"не", "нет", "никогда", "ни"}}
INTENSIFIERS = {"very", "really", "so", "extremely", "çox", "lap", "olduqca", "очень", "слишком", "крайне"}

STOPWORDS = {
    "en": {"the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "to", "of", "in", "on", "for",
           "with", "it", "this", "that", "i", "you", "we", "they", "my", "our", "your", "at", "by", "as",
           "be", "have", "has", "had", "do", "did", "so", "very", "really", "just", "too", "from", "me"},
    "az": {"və", "bir", "bu", "o", "ki", "üçün", "ilə", "də", "da", "amma", "çox", "mən", "biz", "siz",
           "olan", "var", "yox", "hər", "ən", "necə", "nə", "bu", "isə", "kimi", "ancaq", "lakin"},
    "ru": {"и", "в", "на", "с", "по", "за", "о", "от", "что", "это", "как", "но", "а", "я", "мы", "вы",
           "они", "очень", "уже", "так", "же", "бы", "не", "для", "к", "у", "то", "все", "был", "была"},
}
CATEGORIES = {
    "product": {"product", "app", "feature", "quality", "device", "item", "məhsul", "mehsul", "tətbiq",
                "keyfiyyət", "продукт", "качество", "приложение", "товар", "функция"},
    "service": {"service", "support", "staff", "delivery", "help", "agent", "response", "xidmət", "xidmet",
                "dəstək", "destek", "çatdırılma", "сервис", "поддержка", "доставка", "сотрудник", "ответ"},
    "pricing": {"price", "cost", "expensive", "cheap", "fee", "billing", "subscription", "qiymət", "qiymet",
                "baha", "ucuz", "ödəniş", "цена", "дорого", "дёшево", "дешево", "стоимость", "оплата"},
}


def detect_language(text):
    t = text.lower()
    if re.search(r"[а-яё]", t):
        return "ru"
    if re.search(r"[əğıöüşç]", t):
        return "az"
    return "en"


def _tokens(text):
    return re.findall(r"[\wа-яёəğıöüşçƏĞİÖÜŞÇ]+", text.lower())


def analyze_sentiment(text, lang=None):
    lang = lang or detect_language(text)
    toks = _tokens(text)
    pos = neg = 0.0
    pos_words, neg_words = POS.get(lang, set()), NEG.get(lang, set())
    negations = NEGATIONS.get(lang, set())
    for i, w in enumerate(toks):
        weight = 1.5 if (i > 0 and toks[i - 1] in INTENSIFIERS) else 1.0
        # negation may precede (EN/RU: "not good", "не хорошо") or follow (AZ: "yaxşı deyil")
        negated = (i > 0 and toks[i - 1] in negations) or (i + 1 < len(toks) and toks[i + 1] in negations)
        if w in pos_words:
            neg += weight if negated else 0
            pos += 0 if negated else weight
        elif w in neg_words:
            pos += weight if negated else 0
            neg += 0 if negated else weight
    if pos + neg == 0:
        score = 0.5
    else:
        score = (pos + 0.5) / (pos + neg + 1.0)  # smoothed positive ratio
    score = round(max(0.0, min(1.0, score)), 3)
    label = "negative" if score < 0.4 else ("positive" if score > 0.6 else "neutral")
    return {"score": score, "label": label, "language": lang}


def extract_keywords(text, lang=None, top=6):
    lang = lang or detect_language(text)
    stops = STOPWORDS.get(lang, set()) | STOPWORDS["en"]
    toks = [w for w in _tokens(text) if len(w) >= 3 and w not in stops and not w.isdigit()]
    counts = Counter(toks)
    if not counts:
        return []
    mx = max(counts.values())
    return [{"word": w, "weight": round(c / mx, 2)} for w, c in counts.most_common(top)]


def classify_category(text):
    toks = set(_tokens(text))
    best, score = "general", 0
    for cat, words in CATEGORIES.items():
        hits = len(toks & words)
        if hits > score:
            best, score = cat, hits
    return best


def analyze(text, lang=None):
    lang = lang or detect_language(text)
    s = analyze_sentiment(text, lang)
    return {
        **s,
        "category": classify_category(text),
        "keywords": extract_keywords(text, lang),
    }
