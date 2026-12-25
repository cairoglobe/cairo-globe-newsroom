#!/usr/bin/env python3
"""
CAIRO GLOBE — محرك غرفة الأخبار
يجمع الأخبار من مصادر حقيقية (RSS + GDELT + Wikipedia + Google Trends + Launch Library + Nager.Date)
ثم يجمّع القصص ويقيّم أهميتها ومستوى الثقة فيها، ويكتب ملفات JSON تقرأها لوحة التحكم.

لا توجد أي بيانات تجريبية: إذا فشل مصدر، يُسجَّل الفشل في health.json ولا يُستبدل بشيء.
التشغيل:  python collector/collect.py --out site/data --state state --archive archive
"""
import argparse, hashlib, html, json, math, os, re, sys, time
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

import feedparser
import requests

HERE = Path(__file__).resolve().parent
UA = "CairoGlobeNewsroom/1.0 (newsroom monitoring; contact via GitHub repo)"
NOW = datetime.now(timezone.utc)
try:
    from zoneinfo import ZoneInfo
    CAIRO_TZ = ZoneInfo("Africa/Cairo")
except Exception:  # احتياط
    CAIRO_TZ = timezone(timedelta(hours=2))
CAIRO_NOW = NOW.astimezone(CAIRO_TZ)
HTTP = requests.Session()
HTTP.headers.update({"User-Agent": UA})

WINDOW_HOURS = 72          # نحتفظ بآخر 72 ساعة من المقالات (لازمة لـ«مصر في عيون العالم»)
CLUSTER_HOURS = 24         # اللوحة تعرض قصص آخر 24 ساعة فقط
GDELT_COUNTRIES_PER_RUN = 15
GDELT_PAUSE = 5.5          # GDELT يطلب ثانية 5 بين الطلبات

health = []                # تقرير صحة المصادر


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def record(source_id, name, kind, ok, count=0, error=None, url=None):
    health.append({"id": source_id, "name": name, "kind": kind, "ok": ok, "count": count,
                   "error": (str(error)[:200] if error else None), "url": url,
                   "checked_at": NOW.isoformat()})


def uid(s):
    return hashlib.sha1(s.encode("utf-8")).hexdigest()[:14]


def clean(text, n=None):
    t = re.sub(r"<[^>]+>", " ", html.unescape(text or ""))
    t = re.sub(r"\s+", " ", t).strip()
    return (t[:n] + "…") if n and len(t) > n else t


def domain_of(url):
    m = re.match(r"https?://([^/]+)", url or "")
    d = (m.group(1) if m else "").lower()
    return d[4:] if d.startswith("www.") else d


def parse_dt(v):
    if not v:
        return None
    try:
        if re.fullmatch(r"\d{8}T\d{6}Z", v):  # صيغة GDELT
            return datetime.strptime(v, "%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc)
        if re.match(r"\d{4}-\d{2}-\d{2}", v):
            d = datetime.fromisoformat(v.replace("Z", "+00:00"))
            return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
        return parsedate_to_datetime(v).astimezone(timezone.utc)
    except Exception:
        return None


# ---- تاريخ الخبر: خبر من غير تاريخ معروف ما ينفعش يتسجل «الآن» كل مرة، وإلا الخبر القديم يرجع يظهر كأنه جديد
URL_DATE_RE = re.compile(r"(?<!\d)(20\d{2})[/-](0?[1-9]|1[0-2])[/-](0?[1-9]|[12]\d|3[01])(?!\d)")
UNDATED = {}               # بصمة الرابط ← أول مرة شفناه (محفوظة بين التشغيلات)
SEEN_SRC = set()
KNOWN_SRC = set()          # مصادر شفنا قائمتها قبل كده


def entry_dt(e, url, src_key):
    """تاريخ النشر الحقيقي، أو None لو الخبر قديم/مجهول التاريخ ولازم يتساب."""
    d = parse_dt(e.get("published")) or parse_dt(e.get("updated"))
    if not d:
        for k in ("published_parsed", "updated_parsed"):
            if e.get(k):
                try:
                    d = datetime(*e[k][:6], tzinfo=timezone.utc)
                    break
                except Exception:
                    pass
    if d:
        # مواقع بتكتب توقيتها المحلي على إنه جرينتش: الخبر بيبان «من المستقبل». نعتبره وصل دلوقتي بدل ما يتأخر ساعات
        return None if d > NOW + timedelta(hours=14) else min(d, NOW)
    key = uid(url)
    if key in UNDATED:
        return parse_dt(UNDATED[key])
    m = URL_DATE_RE.search(url)
    day = None
    if m:
        try:
            day = datetime(int(m[1]), int(m[2]), int(m[3]), tzinfo=timezone.utc)
        except ValueError:
            pass
    fresh = NOW - day < timedelta(hours=30) if day else src_key in KNOWN_SRC   # مصدر جديد علينا: قائمته الأولى أخبار مجهولة العمر
    UNDATED[key] = (NOW if fresh else (day or NOW - timedelta(days=10))).isoformat()
    return parse_dt(UNDATED[key])


def get(url, **kw):
    r = HTTP.get(url, timeout=kw.pop("timeout", 25), **kw)
    r.raise_for_status()
    return r


# ---------------------------------------------------------------- الدول والتصنيفات
COUNTRIES = json.load(open(HERE / "countries.json", encoding="utf-8"))
CBY = {c["code"]: c for c in COUNTRIES}
_name_to_code = {}
for c in COUNTRIES:
    for n in c["names"]:
        _name_to_code.setdefault(n.lower(), c["code"])
_names_sorted = sorted(_name_to_code, key=len, reverse=True)
# حدود الكلمة للاتينية، وللعربية نسمح بالبادئات (و، ب، ل، ف) و"ال"
COUNTRY_RE = re.compile(
    r"(?<![\w])(?:[وبلف]?)(" + "|".join(re.escape(n) for n in _names_sorted) + r")(?![\w])",
    re.IGNORECASE)


def countries_in(text):
    found = []
    for m in COUNTRY_RE.finditer(text or ""):
        code = _name_to_code.get(m.group(1).lower())
        if code and code not in found:
            found.append(code)
    return found


CATEGORIES = {
    "conflicts": ["war", "attack", "strike", "missile", "troops", "military", "killed", "ceasefire", "clashes", "drone", "army", "militia", "shelling",
                  "حرب", "هجوم", "غارة", "صاروخ", "قوات", "عسكري", "قتلى", "هدنة", "اشتباكات", "مسيرة", "جيش", "قصف",
                  "guerre", "attaque", "frappe", "armée", "guerra", "ataque", "ejército", "война", "удар"],
    "politics": ["president", "minister", "election", "parliament", "government", "summit", "diplomat", "sanctions", "talks", "vote", "treaty", "embassy",
                 "رئيس", "وزير", "انتخابات", "برلمان", "حكومة", "قمة", "دبلوماسي", "عقوبات", "مفاوضات", "سفارة", "اتفاق",
                 "président", "ministre", "élection", "gouvernement", "presidente", "ministro", "elecciones", "gobierno", "выборы", "президент"],
    "economy": ["economy", "inflation", "oil", "market", "stocks", "bank", "trade", "tariff", "gdp", "currency", "imf", "investment", "prices",
                "اقتصاد", "تضخم", "نفط", "بورصة", "بنك", "تجارة", "رسوم جمركية", "عملة", "صندوق النقد", "استثمار", "أسعار", "دولار",
                "économie", "pétrole", "economía", "petróleo", "экономика", "нефть"],
    "science": ["scientists", "study", "research", "discovery", "space", "nasa", "ai ", "artificial intelligence", "telescope", "vaccine", "species", "fossil", "quantum", "university",
                "علماء", "دراسة", "بحث", "اكتشاف", "فضاء", "الذكاء الاصطناعي", "تلسكوب", "جامعة", "لقاح",
                "scientifiques", "découverte", "científicos", "descubrimiento", "учёные"],
    "humanitarian": ["refugees", "famine", "aid", "displaced", "humanitarian", "flood", "earthquake", "cholera", "hunger",
                     "لاجئين", "مجاعة", "مساعدات", "نازحين", "إنساني", "فيضان", "زلزال", "كوليرا", "جوع", "réfugiés", "refugiados"],
    "culture": ["film", "festival", "museum", "book", "art ", "music", "award", "archaeolog",
                "فيلم", "مهرجان", "متحف", "كتاب", "فن", "موسيقى", "جائزة", "أثري", "آثار", "festival", "musée", "museo"],
    "sports": ["football", "cup", "olympic", "league", "match", "tournament", "fifa", "champions",
               "كرة", "كأس", "أولمبي", "دوري", "مباراة", "بطولة", "منتخب", "fútbol", "football", "coupe", "copa"],
    "environment": ["climate", "emissions", "wildfire", "heatwave", "drought", "biodiversity", "cop3",
                    "مناخ", "انبعاثات", "حرائق", "موجة حر", "جفاف", "climat", "clima"],
}
ACHIEVEMENT = ["breakthrough", "first ever", "record", "discovered", "won ", "wins", "invented", "milestone", "award",
               "إنجاز", "لأول مرة", "رقم قياسي", "اكتشف", "فاز", "يفوز", "ابتكار", "اختراع", "جائزة",
               "première", "récord", "primera vez", "descubren"]
BREAKING = ["breaking", "urgent", "just in", "عاجل", "urgente", "dernière minute", "срочно"]
ARAB_TERMS = ["arab", "عرب", "الجامعة العربية", "suez", "السويس", "gulf", "الخليج", "nile", "النيل", "red sea", "البحر الأحمر", "opec", "أوبك"]

SCI_TIERS = {"science"}

# ---------------------------------------------------------------- تبويبات Cairo Globe
TAB_AR = {"egypt": "مصر", "world": "العالم", "politics": "سياسة", "economy": "اقتصاد", "science": "علوم وتكنولوجيا وذكاء اصطناعي",
          "opinion": "رأي", "culture": "ثقافة", "sports": "رياضة"}
CAT_TO_TAB = {"politics": "politics", "conflicts": "politics", "economy": "economy", "science": "science",
              "culture": "culture", "sports": "sports"}
ENTREPRENEUR = ["startup", "start-up", "funding round", "venture capital", "series a", "series b", "unicorn", "entrepreneur", "incubator", "accelerator",
                "شركة ناشئة", "الشركات الناشئة", "ريادة الأعمال", "رواد الأعمال", "رائد أعمال", "جولة تمويل", "حاضنة أعمال", "مسرعة أعمال", "تمويل استثماري"]
UNIVERSITY = ["university", "universities", "campus", "students", "scholarship", "professor", "academic", "higher education", "ranking",
              "جامعة", "الجامعات", "جامعي", "طلاب", "الطلاب", "منحة", "منح دراسية", "أستاذ", "التعليم العالي", "أكاديمي", "تصنيف", "كلية",
              "université", "étudiants", "universidad", "estudiantes"]
REGION_ORDER = ["middle_east", "africa", "europe", "asia", "americas", "oceania"]


def assign_tabs(c, text):
    """يُسند لكل قصة تبويبًا رئيسيًا واحدًا + تبويبات ثانوية، وللعالم منطقة على طريقة رويترز."""
    t = text.lower()
    eg = "EG" in c["countries"]
    primary = CAT_TO_TAB.get(c["categories"][0])
    if not primary:
        primary = "egypt" if eg else "world"
    tabs = [primary]
    if eg and "egypt" not in tabs:
        tabs.append("egypt")
    others = [k for k in c["countries"] if k != "EG"]
    region = None
    if others or not eg:
        conts = [CBY[k]["continent"] for k in others if k in CBY and CBY[k].get("continent") in REGION_ORDER]
        region = conts[0] if conts else None
        if "world" not in tabs and (others or not eg):
            tabs.append("world")
    for cat in c["categories"][1:]:
        tb = CAT_TO_TAB.get(cat)
        if tb and tb not in tabs:
            tabs.append(tb)
    sub = []
    if any(w in t for w in ENTREPRENEUR):
        sub.append("entrepreneurship")
    if any(w in t for w in UNIVERSITY):
        sub.append("universities")
    if sub and "science" not in tabs:
        tabs.append("science")
    return {"tab": primary, "tabs": tabs, "region": region, "sci_sub": sub}


def categorize(text):
    t = (text or "").lower()
    scores = {k: sum(1 for w in ws if w in t) for k, ws in CATEGORIES.items()}
    best = [k for k, v in sorted(scores.items(), key=lambda x: -x[1]) if v > 0][:2]
    return best or ["general"]


STOP = set("""the a an of to in on for and or with by from at as is are was were be been has have had it its this that these those
after over into about amid says said say will would could new more than not but who what why how when where up out off his her their they
he she we you our your after before during between under against news live update updates video watch report reports latest year years day
le la les des du de un une et en au aux pour par sur dans est sont avec qui que ne pas plus
el la los las de del un una y en por para con que se es su al lo como más
في من على إلى عن مع أن إن هذا هذه ذلك التي الذي الذين بعد قبل خلال حول بين كان كانت يكون تم قد لا ما لم لن أو ثم كما بين عند حتى منذ وفق أمام بشأن نحو ضد دون
و ب ل يوم العام عام اليوم أمس جديد جديدة عاجل فيديو شاهد تقرير
""".split())
TOKEN_RE = re.compile(r"[\w\u0600-\u06FF]+", re.UNICODE)


def norm_ar(w):
    w = re.sub("[إأآا]", "ا", w)
    w = w.replace("ة", "ه").replace("ى", "ي")
    if w.startswith("ال") and len(w) > 4:
        w = w[2:]
    return w


def tokens(text):
    out = []
    for w in TOKEN_RE.findall((text or "").lower()):
        if w in STOP or w.isdigit() or len(w) < 3:
            continue
        out.append(norm_ar(w) if re.search(r"[\u0600-\u06FF]", w) else w)
    return out


# ---------------------------------------------------------------- الجمع
def get_feed(url, **kw):
    r = requests.get(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"},
                     timeout=kw.pop("timeout", 15), **kw)
    r.raise_for_status()
    return r


def fetch_rss(src):
    items = []
    try:
        r = get_feed(src["url"])
        feed = feedparser.parse(r.content)
        for e in feed.entries[:60]:
            url = e.get("link")
            title = clean(e.get("title"))
            if not url or not title:
                continue
            gn = "news.google.com" in src["url"]
            if gn and " - " in title:
                title = title.rsplit(" - ", 1)[0].strip()
            dom = domain_of((e.get("source") or {}).get("href") or "") if gn else domain_of(url)
            pub = entry_dt(e, url, src["id"])
            if not pub:
                continue
            items.append({"title": title, "summary": "" if gn else clean(e.get("summary") or e.get("description"), 400),
                          "url": url, "source": src["name"], "domain": dom or domain_of(url), "lang": src["lang"],
                          "pub_country": src["country"], "tier": src["tier"], "published": pub.isoformat(),
                          "via": "rss", "image": (e.get("media_content") or [{}])[0].get("url") if e.get("media_content") else None})
        if feed.entries:
            SEEN_SRC.add(src["id"])
        record(src["id"], src["name"], "rss", bool(items), len(items), None if items else "الملف لا يحتوي عناصر", src["url"])
    except Exception as ex:
        record(src["id"], src["name"], "rss", False, 0, ex, src["url"])
    return items


GNEWS = "https://news.google.com/rss/search"
GN_ED = {"ar": ("ar", "EG", "EG:ar"), "en": ("en-US", "US", "US:en"), "fr": ("fr", "FR", "FR:fr"), "es": ("es-419", "MX", "MX:es-419"), "de": ("de", "DE", "DE:de"),
         "pt": ("pt-BR", "BR", "BR:pt-419"), "it": ("it", "IT", "IT:it"), "ru": ("ru", "RU", "RU:ru"), "tr": ("tr", "TR", "TR:tr"), "ja": ("ja", "JP", "JP:ja"),
         "ko": ("ko", "KR", "KR:ko"), "zh": ("zh-CN", "CN", "CN:zh-Hans"), "id": ("id", "ID", "ID:id"), "uk": ("uk", "UA", "UA:uk"), "pl": ("pl", "PL", "PL:pl")}
def gn_site_url(dom, lang):
    hl, gl, ce = GN_ED.get(lang, GN_ED["en"])
    from urllib.parse import quote
    return f"{GNEWS}?q={quote('site:' + dom)}+when:2d&hl={hl}&gl={gl}&ceid={ce}"
GN_LOCALE = {"ar": ("ar", "EG", "EG:ar"), "en": ("en-US", "US", "US:en"), "fr": ("fr", "FR", "FR:fr"), "es": ("es-419", "US", "US:es-419")}


def fetch_gnews(grp):
    """مواقع بلا RSS عام (رويترز، أسوشيتد برس، المواقع الرسمية...): نقرأ أحدث ما نشرته عبر بحث Google News المجاني.
    كل خبر يُنسب إلى موقعه الحقيقي (من وسم source) وليس إلى Google."""
    items = []
    sites = grp["sites"]
    q = " OR ".join(f"site:{d}" for d in sites) + " when:1d"
    hl, gl, ceid = GN_LOCALE.get(grp["lang"], GN_LOCALE["en"])
    try:
        r = get_feed(GNEWS, params={"q": q, "hl": hl, "gl": gl, "ceid": ceid})
        feed = feedparser.parse(r.content)
        for e in feed.entries[:100]:
            url, title = e.get("link"), clean(e.get("title"))
            src = e.get("source") or {}
            dom = domain_of(src.get("href") or "")
            info = next((v for d, v in sites.items() if dom == d or dom.endswith("." + d)), None)
            if not url or not title or not info:
                continue
            name, tier, country = info
            title = re.sub(r"\s+[-–|]\s+" + re.escape(clean(src.get("title") or "")) + r"$", "", title) if src.get("title") else title
            pub = entry_dt(e, url, "gnews")
            if not pub:
                continue
            items.append({"title": title, "summary": "", "url": url, "source": name, "domain": dom, "lang": grp["lang"],
                          "pub_country": country, "tier": tier, "published": pub.isoformat(), "via": "gnews", "image": None})
        record(grp["id"], grp["name"], "google-news", bool(items), len(items), None if items else "لا نتائج في آخر 24 ساعة", r.url)
    except Exception as ex:
        record(grp["id"], grp["name"], "google-news", False, 0, ex, GNEWS)
        _gn["err"] = True
    return items


GN_EDITIONS_PER_RUN = 20


def fetch_gn_edition(ed):
    """أهم عناوين اللحظة في دولة ما كما يرتبها إصدار Google News الخاص بها (من أهم مواقع تلك الدولة)."""
    items = []
    hl, gl, ceid, lang = ed
    try:
        r = get_feed("https://news.google.com/rss", params={"hl": hl, "gl": gl, "ceid": ceid})
        feed = feedparser.parse(r.content)
        for rank, e in enumerate(feed.entries[:40], 1):
            url, title = e.get("link"), clean(e.get("title"))
            src = e.get("source") or {}
            name, dom = clean(src.get("title") or ""), domain_of(src.get("href") or "")
            if not url or not title or not dom:
                continue
            if name:
                title = re.sub(r"\s+[-–|]\s+" + re.escape(name) + r"$", "", title)
            pub = entry_dt(e, url, "gnews")
            if not pub:
                continue
            items.append({"title": title, "summary": "", "url": url, "source": name or dom, "domain": dom, "lang": lang,
                          "pub_country": gl, "tier": "major", "published": pub.isoformat(), "via": "gnews-edition", "image": None,
                          "front": {gl: [rank, NOW.isoformat()]}})
        record("gn-ed-" + gl, f"أهم أخبار {CBY.get(gl, {}).get('ar', gl)} (Google News)", "google-news", bool(items), len(items),
               None if items else "لا عناصر", r.url)
    except Exception as ex:
        record("gn-ed-" + gl, f"أهم أخبار {CBY.get(gl, {}).get('ar', gl)} (Google News)", "google-news", False, 0, ex, None)
        _gn["err"] = True
    return items


def fetch_gn_topic(tp):
    """بحث موضوعي في Google News لضمان حد أدنى من الأخبار في كل تبويب (ثقافة، رياضة، جامعات...)."""
    items = []
    hl, gl, ceid = GN_LOCALE.get(tp["lang"], GN_LOCALE["en"])
    try:
        r = get_feed(GNEWS, params={"q": tp["q"] + " when:1d", "hl": hl, "gl": gl, "ceid": ceid})
        feed = feedparser.parse(r.content)
        for e in feed.entries[:40]:
            url, title = e.get("link"), clean(e.get("title"))
            src = e.get("source") or {}
            name, dom = clean(src.get("title") or ""), domain_of(src.get("href") or "")
            if not url or not title or not dom:
                continue
            if name:
                title = re.sub(r"\s+[-–|]\s+" + re.escape(name) + r"$", "", title)
            pub = entry_dt(e, url, "gnews")
            if not pub:
                continue
            items.append({"title": title, "summary": "", "url": url, "source": name or dom, "domain": dom, "lang": tp["lang"],
                          "pub_country": tp.get("country") or "", "tier": "major", "published": pub.isoformat(), "via": "gnews-topic",
                          "image": None, "tab_hint": tp.get("tab")})
        record(tp["id"], tp["name"], "google-news", bool(items), len(items), None if items else "لا نتائج", r.url)
    except Exception as ex:
        record(tp["id"], tp["name"], "google-news", False, 0, ex, None)
        _gn["err"] = True
    return items


_gn = {"fails": 0}


def gn_open():
    return _gn["fails"] < 3   # إذا رفض Google News ثلاث مرات متتالية نتوقف عنه في هذا التشغيل


def collect_google_news(cfg, state):
    """Google News: يُجرَّب أولًا؛ وإذا حجب خوادم GitHub (503/429) نتوقف فورًا ونعتمد على GDELT للمجموعات نفسها."""
    items = []
    def run(fn, x):
        if not gn_open():
            return []
        got = fn(x)
        _gn["fails"] = _gn["fails"] + 1 if _gn.pop("err", False) else 0      # نتيجة فاضية مش معناها حجب؛ الحجب بس هو الخطأ
        time.sleep(1.2)
        return got
    eds = cfg.get("google_news_editions", [])
    prio = [e for e in eds if e[1] in cfg.get("google_news_every_run", [])]   # مصر والدول العربية: كل تشغيل
    rest = [e for e in eds if e not in prio]
    i = state.get("gn_edition_idx", 0) % max(len(rest), 1)
    batch = rest[i:i + GN_EDITIONS_PER_RUN] + rest[:max(0, i + GN_EDITIONS_PER_RUN - len(rest))]
    state["gn_edition_idx"] = (i + GN_EDITIONS_PER_RUN) % max(len(rest), 1)
    for ed in prio:                                 # صدارة مصر والدول الأساسية الأول، علشان ما تضيعش لو جوجل وقف الطلبات
        items += run(fetch_gn_edition, ed)
    for tp in cfg.get("google_news_topics", []):
        items += run(fetch_gn_topic, tp)
    for grp in cfg.get("google_news", []):          # مجموعات المواقع: كل تشغيل
        items += run(fetch_gnews, grp)
    for ed in batch:
        items += run(fetch_gn_edition, ed)
    if not gn_open():
        log("Google News يرفض الطلبات من خوادم GitHub الآن — تم الاعتماد على GDELT والخلاصات المباشرة")
        record("google-news-blocked", "Google News (موقوف في هذا التشغيل: يرفض خوادم GitHub)", "google-news", False, 0,
               "رفض 3 طلبات متتالية — جُمعت نفس المجموعات عبر GDELT", None)
    return items


GDELT_API = "https://api.gdeltproject.org/api/v2/doc/doc"
GDELT_LANG = {"arabic": "ar", "english": "en", "french": "fr", "spanish": "es", "russian": "ru", "chinese": "zh", "portuguese": "pt", "turkish": "tr",
              "persian": "fa", "hindi": "hi", "german": "de", "italian": "it", "japanese": "ja", "korean": "ko", "indonesian": "id", "swahili": "sw",
              "urdu": "ur", "hebrew": "he", "dutch": "nl", "polish": "pl", "ukrainian": "uk", "bengali": "bn", "thai": "th", "vietnamese": "vi", "greek": "el"}
GDELT_MAX_PER_RUN = 32        # حد أقصى للطلبات في التشغيل الواحد (GDELT يحدّ عدد الطلبات من خوادم GitHub المشتركة)
GDELT_BUDGET_SEC = 170        # أقل من 3 دقائق: GDELT بيرفض خوادم GitHub كتير، ومش لازم يعطّل باقي الأخبار
_gd = {"n": 0, "fails": 0, "t0": None}


def gdelt_open():
    if _gd["t0"] is None:
        _gd["t0"] = time.time()
    return _gd["n"] < GDELT_MAX_PER_RUN and _gd["fails"] < 5 and time.time() - _gd["t0"] < GDELT_BUDGET_SEC
GDELT_CC = {"United States": "US", "United Kingdom": "GB"}


def gdelt(query, label, timespan="3h", maxrecords=75):
    items = []
    if not gdelt_open():
        return items
    _gd["n"] += 1
    try:
        params = {"query": query, "mode": "artlist", "format": "json", "maxrecords": maxrecords, "timespan": timespan, "sort": "hybridrel"}
        try:
            r = get(GDELT_API, params=params, timeout=20)
        except requests.HTTPError as he:
            if he.response is not None and he.response.status_code == 429:   # تجاوز الحد: انتظر ثم أعد مرة واحدة
                time.sleep(8)
                r = get(GDELT_API, params=params, timeout=20)
            else:
                raise
        try:
            data = r.json()
        except ValueError:
            raise RuntimeError("GDELT: " + r.text[:150])
        for a in data.get("articles", []):
            sc = a.get("sourcecountry") or ""
            code = GDELT_CC.get(sc) or _name_to_code.get(sc.lower())
            items.append({"title": clean(a.get("title")), "summary": "", "url": a.get("url"),
                          "source": a.get("domain"), "domain": domain_of(a.get("url")),
                          "lang": GDELT_LANG.get((a.get("language") or "").lower(), (a.get("language") or "")[:2].lower()),
                          "language_name": a.get("language"), "pub_country": code, "tier": "local",
                          "published": (parse_dt(a.get("seendate")) or NOW).isoformat(), "via": "gdelt",
                          "image": a.get("socialimage") or None})
        record("gdelt:" + label, "GDELT – " + label, "gdelt", True, len(items), None, GDELT_API)
        _gd["fails"] = 0
    except Exception as ex:
        _gd["fails"] += 1
        record("gdelt:" + label, "GDELT – " + label, "gdelt", False, 0, ex, GDELT_API)
    time.sleep(GDELT_PAUSE)
    return items


def gdelt_sites(grp):
    """مجموعة مواقع عبر GDELT (بديل Google News حين يحجب خوادم GitHub): كل خبر يُنسب لموقعه الحقيقي."""
    q = "(" + " OR ".join(f"domain:{d}" for d in grp["sites"]) + ")" if len(grp["sites"]) > 1 else f"domain:{next(iter(grp['sites']))}"
    out = []
    for it in gdelt(q, "sites:" + grp["id"], "24h", 75):
        info = next((v for d, v in grp["sites"].items() if it["domain"] == d or it["domain"].endswith("." + d)), None)
        if info:
            it["source"], it["tier"], it["pub_country"] = info[0], info[1], info[2]
            out.append(it)
    return out


def gdelt_topic(tp):
    out = gdelt(tp["gdelt"], "topic:" + tp["id"], "24h", 75)
    for it in out:
        it["tab_hint"] = tp.get("tab")
    return out


def collect_gdelt(cfg, state):
    """GDELT بتدوير: مجموعات مصر كل تشغيل، ثم دوران على (مجموعات المواقع + الموضوعات + اللغات)، ثم دوران على كل دول العالم."""
    items = []
    groups = cfg.get("google_news", [])
    prio = [g for g in groups if g["id"].startswith("gn-eg")]
    jobs = [("site", g) for g in groups if g not in prio] + [("topic", t) for t in cfg.get("google_news_topics", []) if t.get("gdelt")] + \
           [("lang", l) for l in cfg["gdelt_languages"]]
    for g in prio:
        items += gdelt_sites(g)
    n = 14
    i = state.get("gdelt_job_idx", 0) % max(len(jobs), 1)
    batch = (jobs[i:] + jobs[:i])[:n]
    state["gdelt_job_idx"] = (i + n) % max(len(jobs), 1)
    for kind, x in batch:
        if kind == "site":
            items += gdelt_sites(x)
        elif kind == "topic":
            items += gdelt_topic(x)
        else:
            items += gdelt(f"sourcelang:{x}", "lang:" + x, "3h")
    # تدوير على كل دول العالم
    k = 10
    j = state.get("gdelt_country_idx", 0)
    cbatch = COUNTRIES[j:j + k]
    state["gdelt_country_idx"] = (j + k) % len(COUNTRIES)
    for c in cbatch:
        q = re.sub(r"[^a-z]", "", c["en"].lower())
        got = gdelt(f"sourcecountry:{q}", "country:" + c["code"], "24h", 50)
        for g in got:
            g["pub_country"] = g["pub_country"] or c["code"]
        items += got
    if not gdelt_open():
        log(f"GDELT: توقف عند {_gd['n']} طلبًا (الحد/المهلة/رفض متكرر)")
    return items


# ---------------------------------------------------------------- الترندات الخارجية
def wikipedia_top(langs, state):
    """أكثر المقالات قراءة في ويكيبيديا أمس، مقارنةً باليوم السابق لاكتشاف الصاعد."""
    cache = state.setdefault("wiki_cache", {})
    out = {}
    skip = re.compile(r"^(Main_Page|Special:|Wikipedia:|Portal:|File:|Help:|Talk:|Category:|Template:|الصفحة_الرئيسية|خاص:|ويكيبيديا:|Spécial:|Wikipédia:|Especial:|Служебная:|Заглавная|Hauptseite|Anasayfa|Özel:|ویژه:|Página_principal)", re.I)

    def day(lang, d):
        key = f"{lang}:{d:%Y-%m-%d}"
        if key in cache:
            return cache[key]
        r = get(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/top/{lang}.wikipedia/all-access/{d:%Y/%m/%d}")
        arts = [a for a in r.json()["items"][0]["articles"] if not skip.match(a["article"]) and "-" != a["article"]][:100]
        cache[key] = [[a["article"], a["views"]] for a in arts]
        return cache[key]

    for lang in langs:
        try:
            for back in (1, 2):
                try:
                    d1 = (NOW - timedelta(days=back)).date()
                    cur = day(lang, d1)
                    break
                except requests.HTTPError:
                    cur = None
            if cur is None:
                raise RuntimeError("لا تتوفر بيانات أمس بعد")
            try:
                prev = {a for a, _ in day(lang, d1 - timedelta(days=1))}
            except Exception:
                prev = set()
            out[lang] = {"date": str(d1), "items": [
                {"title": a.replace("_", " "), "views": v, "new_today": a not in prev,
                 "url": f"https://{lang}.wikipedia.org/wiki/{a}"} for a, v in cur[:40]]}
            record("wiki:" + lang, f"Wikipedia ({lang}) – الأكثر قراءة", "trends", True, len(cur))
        except Exception as ex:
            record("wiki:" + lang, f"Wikipedia ({lang}) – الأكثر قراءة", "trends", False, 0, ex)
    # تنظيف الكاش القديم
    for k in list(cache):
        if k.split(":")[1] < str((NOW - timedelta(days=5)).date()):
            del cache[k]
    return out


def google_trends(geos):
    out = {}
    for geo in geos:
        url = f"https://trends.google.com/trending/rss?geo={geo}"
        try:
            feed = feedparser.parse(get(url).content)
            rows = []
            for e in feed.entries[:20]:
                rows.append({"term": clean(e.get("title")), "traffic": e.get("ht_approx_traffic"),
                             "started": (parse_dt(e.get("published")) or NOW).isoformat(),
                             "news_title": clean(e.get("ht_news_item_title")) or None,
                             "news_url": e.get("ht_news_item_url") or None,
                             "news_source": e.get("ht_news_item_source") or None})
            out[geo] = rows
            record("gtrends:" + geo, f"Google Trends – {geo}", "trends", bool(rows), len(rows), None if rows else "فارغ", url)
        except Exception as ex:
            record("gtrends:" + geo, f"Google Trends – {geo}", "trends", False, 0, ex, url)
    return out


# ---------------------------------------------------------------- الأحداث القادمة
def events(state):
    ev = []
    cache = state.setdefault("events_cache", {})
    # 1) إطلاقات الفضاء — Launch Library 2 (مجاني، نحدّثه كل 6 ساعات احترامًا لحد الاستخدام)
    if NOW.timestamp() - cache.get("launch_ts", 0) > 6 * 3600:
        url = "https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=40&mode=list"
        try:
            res = get(url).json().get("results", [])
            cache["launch"] = [{"title": l.get("name"), "start": l.get("net"), "status": (l.get("status") or {}).get("abbrev"),
                                "location": l.get("location"), "url": f"https://ll.thespacedevs.com/2.2.0/launch/{l.get('id')}/"} for l in res]
            cache["launch_ts"] = NOW.timestamp()
            record("launchlibrary", "Launch Library 2 – إطلاقات الفضاء", "events", True, len(res), None, url)
        except Exception as ex:
            record("launchlibrary", "Launch Library 2 – إطلاقات الفضاء", "events", False, 0, ex, url)
    for l in cache.get("launch", []):
        conf = "confirmed" if l.get("status") == "Go" else "tentative"
        ev.append({"id": uid("launch" + (l["title"] or "") + (l["start"] or "")), "title": l["title"], "title_ar": "إطلاق فضائي: " + (l["title"] or ""),
                   "start": l["start"], "timezone": "UTC", "country": None, "city": l.get("location"),
                   "category": "science", "kind": "space_launch", "status": conf,
                   "status_note": "الموعد مؤكد (Go)" if conf == "confirmed" else "موعد مبدئي قابل للتغيير",
                   "organizer": None, "sources": [{"name": "Launch Library 2 (The Space Devs)", "url": l["url"]}]})
    # 2) العطلات والمناسبات الرسمية لدول العالم — Nager.Date
    if NOW.timestamp() - cache.get("hol_ts", 0) > 12 * 3600:
        url = "https://date.nager.at/api/v3/NextPublicHolidaysWorldwide"
        try:
            cache["hol"] = get(url).json()
            cache["hol_ts"] = NOW.timestamp()
            record("nager", "Nager.Date – العطلات الرسمية عالميًا", "events", True, len(cache["hol"]), None, url)
        except Exception as ex:
            record("nager", "Nager.Date – العطلات الرسمية عالميًا", "events", False, 0, ex, url)
    for h in cache.get("hol", []):
        c = CBY.get(h.get("countryCode"), {})
        ev.append({"id": uid("hol" + h.get("countryCode", "") + h.get("date", "") + h.get("name", "")),
                   "title": h.get("name"), "title_ar": f"{h.get('localName') or h.get('name')} — {c.get('ar', h.get('countryCode'))}",
                   "start": h.get("date"), "timezone": "محلي", "country": h.get("countryCode"), "city": None,
                   "category": "culture", "kind": "holiday", "status": "confirmed", "status_note": "عطلة رسمية معلنة",
                   "organizer": None, "sources": [{"name": "Nager.Date", "url": f"https://date.nager.at/publicholiday/{h.get('countryCode')}"}]})
    # 3) أحداث يضيفها المحرر يدويًا بمصدر رسمي (collector/manual_events.json)
    try:
        n = 0
        for m in json.load(open(HERE / "manual_events.json", encoding="utf-8")).get("events", []):
            if not m.get("sources") or not m.get("start"):
                continue  # لا نقبل حدثًا بلا مصدر أو تاريخ
            m.setdefault("id", uid("man" + m.get("title", "") + m.get("start", "")))
            m.setdefault("kind", "manual")
            m.setdefault("title_ar", m.get("title"))
            m.setdefault("status", "tentative")
            ev.append(m)
            n += 1
        record("manual", "أحداث مضافة يدويًا", "events", True, n)
    except FileNotFoundError:
        pass
    except Exception as ex:
        record("manual", "أحداث مضافة يدويًا", "events", False, 0, ex)

    def start_dt(e):
        return parse_dt(e.get("start")) or NOW + timedelta(days=9999)
    ev = [e for e in ev if start_dt(e) >= NOW - timedelta(hours=6) and start_dt(e) <= NOW + timedelta(days=400)]
    return sorted(ev, key=start_dt)


# ---------------------------------------------------------------- التجميع والتقييم
TIER_W = {"wire": 1.0, "official": 1.0, "major": 0.8, "science": 0.8, "local": 0.4}


def build_clusters(arts):
    recent = [a for a in arts if parse_dt(a["published"]) >= NOW - timedelta(hours=CLUSTER_HOURS)]
    recent.sort(key=lambda a: a["published"], reverse=True)
    clusters, index = [], defaultdict(set)
    for a in recent:
        tk = set(a["_tok"])
        if len(tk) < 2:
            continue
        cand = Counter()
        for t in tk:
            for ci in index[t]:
                cand[ci] += 1
        best, bs = None, 0
        for ci, shared in cand.most_common(15):
            rep = clusters[ci]["rep"]
            j = shared / len(tk | rep)
            if (shared >= 3 and j >= 0.3) or (shared >= 2 and j >= 0.5):
                if j > bs:
                    best, bs = ci, j
        if best is None:
            clusters.append({"rep": tk, "arts": [a]})
            ci = len(clusters) - 1
        else:
            clusters[best]["arts"].append(a)
            ci = best
        for t in tk:
            index[t].add(ci)
    return clusters


def independent_groups(arts):
    """عناوين شبه متطابقة من مواقع مختلفة = غالبًا منقولة عن مصدر واحد."""
    groups = []
    for a in arts:
        tk = set(a["_tok"])
        for g in groups:
            if len(tk & g["tok"]) / max(1, len(tk | g["tok"])) >= 0.8:
                g["domains"].add(a["domain"])
                break
        else:
            groups.append({"tok": tk, "domains": {a["domain"]}})
    return groups


AR_CAT = {"conflicts": "صراعات وأزمات", "politics": "سياسة ودبلوماسية", "economy": "اقتصاد وأعمال", "science": "علوم وتكنولوجيا",
          "humanitarian": "أزمات إنسانية", "culture": "ثقافة وفنون", "sports": "رياضة", "environment": "بيئة ومناخ", "general": "عام"}
CONT_AR = {"africa": "أفريقيا", "middle_east": "الشرق الأوسط", "europe": "أوروبا", "asia": "آسيا", "americas": "الأمريكتان", "oceania": "أوقيانوسيا", "other": "أخرى"}


def front_pages(arts, hours=4):
    """الدول اللي القصة في صدارة أخبارها دلوقتي (ترتيب إصدار Google News لكل دولة) ← أحسن ترتيب."""
    lim, out = (NOW - timedelta(hours=hours)).isoformat(), {}
    for a in arts:
        for ed, (rank, at) in (a.get("front") or {}).items():
            if at >= lim:
                out[ed] = min(rank, out.get(ed, 99))
    return out


def score_cluster(c):
    arts = sorted(c["arts"], key=lambda a: a["published"])
    domains = {a["domain"] for a in arts}
    groups = independent_groups(arts)
    indep = len(groups)
    pub_countries = {a["pub_country"] for a in arts if a.get("pub_country")}
    langs = {a["lang"] for a in arts if a.get("lang")}
    mentioned = Counter(code for a in arts for code in a["_countries"])
    tiers = Counter(a["tier"] for a in arts)
    newest, oldest = parse_dt(arts[-1]["published"]), parse_dt(arts[0]["published"])
    age_h = (NOW - newest).total_seconds() / 3600
    last2h = sum(1 for a in arts if parse_dt(a["published"]) >= NOW - timedelta(hours=2))
    text = " ".join(a["title"] + " " + a.get("summary", "") for a in arts).lower()
    cats = Counter(cat for a in arts for cat in a["_cats"])
    cat = [k for k, _ in cats.most_common() if k != "general"][:2] or ["general"]
    arab_countries = [k for k in mentioned if CBY.get(k, {}).get("arab")]
    arab = bool(arab_countries) or any(t in text for t in ARAB_TERMS) or "ar" in langs
    top_tier = max((TIER_W.get(t, 0.4) for t in tiers), default=0.4)

    s_sources = min(35, 12 * math.log2(1 + indep))
    s_spread = min(15, 4 * len(pub_countries) + 2 * len(langs))
    s_tier = 10 * top_tier
    s_recent = max(0, 25 - age_h * 1.7)
    s_velocity = min(10, 2.5 * last2h)
    s_cat = {"conflicts": 8, "politics": 7, "economy": 6, "humanitarian": 7, "science": 5, "environment": 5}.get(cat[0], 3)
    s_arab = 7 if arab else 0
    front = front_pages(arts)
    s_front = min(24, sum((7 if r <= 5 else 4 if r <= 15 else 2) * (1.5 if ed == "EG" else 1) for ed, r in front.items()))   # في الصدارة عند الناس دلوقتي
    score = round(s_sources + s_spread + s_tier + s_recent + s_velocity + s_cat + s_arab + s_front, 1)

    # مؤشر الثقة — مع أسبابه
    reasons_t = []
    if indep >= 3:
        reasons_t.append(f"روايات مستقلة الصياغة: {indep}")
    elif indep == 2:
        reasons_t.append("مصدران مستقلان فقط")
    else:
        reasons_t.append("رواية واحدة فقط حتى الآن")
    dup = len(domains) - indep
    if dup > 0:
        reasons_t.append(f"مواقع نشرت صياغة شبه متطابقة: {dup} — غالبًا منقولة عن أصل واحد ولا تُحسب تأكيدًا مستقلًا")
    if tiers.get("official") or tiers.get("wire"):
        reasons_t.append("بين المصادر جهة رسمية أو وكالة أنباء")
    if len(pub_countries) >= 3:
        reasons_t.append(f"دول النشر: {len(pub_countries)}")
    trust = "high" if indep >= 4 and top_tier >= 0.8 else "medium" if indep >= 2 else "low"

    why = []
    why.append(f"المواد: {len(arts)} | المواقع: {len(domains)} | الروايات المستقلة: {indep}")
    if last2h >= 3:
        why.append(f"يتصاعد — مواد آخر ساعتين: {last2h}")
    if len(pub_countries) >= 3:
        why.append(f"اهتمام دولي — دول النشر: {len(pub_countries)} | اللغات: {len(langs)}")
    if cat[0] in ("conflicts", "politics", "economy", "humanitarian"):
        why.append(f"تصنيف ذو وزن استراتيجي: {AR_CAT[cat[0]]}")
    if front:
        lead = [ed for ed, r in sorted(front.items(), key=lambda x: x[1])]
        why.insert(0, "في صدارة الأخبار الآن في: " + "، ".join(CBY.get(ed, {}).get("ar", ed) for ed in lead[:5]))
    arab_why = None
    if arab_countries:
        arab_why = "يتعلق مباشرة بـ: " + "، ".join(CBY[k]["ar"] for k in arab_countries[:5])
    elif arab:
        arab_why = "يرد فيه ذكر للمنطقة العربية أو تغطيه مصادر عربية"

    labels = []
    if age_h <= 1.5 and (indep >= 3 or any(b in text for b in BREAKING)):
        labels.append("breaking")
    if last2h >= 4:
        labels.append("rising")
    if len(pub_countries) >= 4:
        labels.append("most_shared")
    if arab:
        labels.append("arab_impact")
    if cat[0] in ("conflicts", "politics", "economy") and len(pub_countries) >= 3:
        labels.append("strategic")
    if indep <= 2 and (tiers.get("science") or tiers.get("official")):
        labels.append("watch")
    if any(w in text for w in ACHIEVEMENT) and (cat[0] in ("science", "culture", "sports", "general", "environment")):
        labels.append("achievement")

    rep = max(arts, key=lambda a: (TIER_W.get(a["tier"], 0.4), a["lang"] == "ar", len(a.get("summary", ""))))
    rep_ar = next((a for a in arts if a["lang"] == "ar"), None)
    return {
        "id": uid(arts[0]["url"]), "title": rep["title"], "title_ar": rep_ar["title"] if rep_ar else None,
        "summary": next((a["summary"] for a in arts if a.get("summary")), ""), "image": next((a.get("image") for a in arts if a.get("image")), None),
        "score": score, "score_parts": {"sources": round(s_sources, 1), "spread": round(s_spread, 1), "tier": round(s_tier, 1),
                                        "recency": round(s_recent, 1), "velocity": round(s_velocity, 1), "category": s_cat, "arab": s_arab, "front": round(s_front, 1)},
        "front": front,
        "categories": cat, "labels": labels, "trust": trust, "trust_reasons": reasons_t,
        "why": why, "why_arab": arab_why, "countries": [k for k, _ in mentioned.most_common(6)],
        "continents": sorted({CBY[k]["continent"] for k in mentioned if k in CBY}),
        "pub_countries": sorted(pub_countries), "langs": sorted(langs), "n_articles": len(arts), "n_domains": len(domains),
        "n_independent": indep, "last2h": last2h, "first_seen": oldest.isoformat(), "last_seen": newest.isoformat(),
        "age_hours": round(age_h, 1),
        "articles": [{"title": a["title"], "url": a["url"], "source": a["source"], "domain": a["domain"], "lang": a["lang"],
                      "published": a["published"], "tier": a["tier"], "pub_country": a.get("pub_country")}
                     for a in sorted(arts, key=lambda a: a["published"], reverse=True)[:15]],
    }


# ---------------------------------------------------------------- الترندات من بياناتنا
def rising_terms(arts, upcoming):
    def bucket(h0, h1):
        cnt, dom, langs, ctry, ex, pubc = Counter(), defaultdict(set), defaultdict(set), defaultdict(Counter), defaultdict(list), defaultdict(set)
        for a in arts:
            age = (NOW - parse_dt(a["published"])).total_seconds() / 3600
            if not (h0 <= age < h1):
                continue
            tk = a["_tok"]
            grams = set(tk) | {tk[i] + " " + tk[i + 1] for i in range(len(tk) - 1)}
            for g in grams:
                cnt[g] += 1
                dom[g].add(a["domain"])
                if a.get("pub_country"):
                    pubc[g].add(a["pub_country"])
                langs[g].add(a["lang"])
                for c in a["_countries"] or ([a["pub_country"]] if a.get("pub_country") else []):
                    ctry[g][c] += 1
                if len(ex[g]) < 4:
                    ex[g].append({"title": a["title"], "url": a["url"], "source": a["source"]})
        return cnt, dom, langs, ctry, ex, pubc

    c6, d6, l6, k6, e6, p6 = bucket(0, 6)
    cprev6, *_ = bucket(6, 12)
    cbase, *_ = bucket(6, 48)
    rows = []
    for g, n in c6.items():
        if n < 4 or len(d6[g]) < 3:
            continue
        base_rate = cbase.get(g, 0) / 42
        ratio = (n / 6) / (base_rate + 0.15)
        countries = [k for k, _ in k6[g].most_common(8)]
        conts = {CBY[k]["continent"] for k in countries if k in CBY}
        if len(countries) >= 4 or len(l6[g]) >= 3 or len(p6[g]) >= 4:
            scope = "global"
        elif len(conts) == 1 and len(countries) >= 2:
            scope = "regional"
        else:
            scope = "local"
        rows.append({"term": g, "count_6h": n, "count_prev_6h": cprev6.get(g, 0), "baseline_per_h": round(base_rate, 2),
                     "ratio": round(ratio, 1), "domains": len(d6[g]), "langs": sorted(l6[g]), "countries": countries,
                     "pub_countries": sorted(p6[g]), "scope": scope, "direction": "rising" if ratio >= 2 else "stable", "examples": e6[g]})
    # إزالة الكلمة المفردة إذا كانت جزءًا من عبارة ثنائية أقوى
    rows.sort(key=lambda r: (-r["ratio"] * math.log(1 + r["count_6h"])))
    picked = []
    for r in rows:
        if any(r["term"] in p["term"].split(" ") and p["count_6h"] >= r["count_6h"] * 0.6 for p in picked):
            continue
        picked.append(r)
        if len(picked) >= 40:
            break
    declining = []
    for g, n in cprev6.items():
        if n >= 6 and c6.get(g, 0) <= n * 0.35 and " " in g:
            declining.append({"term": g, "count_prev_6h": n, "count_6h": c6.get(g, 0), "direction": "declining"})
    declining = sorted(declining, key=lambda r: -r["count_prev_6h"])[:15]
    expected = [{"term": e["title"], "start": e["start"], "status": e["status"], "direction": "expected",
                 "note": "حدث مجدول خلال 72 ساعة — مرشح لجذب الاهتمام", "sources": e["sources"]}
                for e in upcoming if e["kind"] != "holiday" and parse_dt(e["start"]) and parse_dt(e["start"]) <= NOW + timedelta(hours=72)][:15]
    return picked, declining, expected


# ---------------------------------------------------------------- الإيجاز الصباحي
PREP = {
    "conflicts": "حدّث الخط الزمني للأحداث، وراقب بيانات الأطراف الرسمية، وافصل بين المؤكد والادعاءات.",
    "politics": "جهّز خلفية عن الأطراف والمواقف المعلنة، وتابع أي تصريحات رسمية أو تصويت مرتقب.",
    "economy": "جهّز الأرقام الأساسية ومقارنة تاريخية، وابحث عن الأثر على الأسعار والأسواق العربية.",
    "humanitarian": "تابع تقارير الأمم المتحدة والمنظمات الإغاثية، وابحث عن قصة إنسانية موثقة.",
    "science": "اقرأ الورقة أو البيان الأصلي، وابحث عن خبير عربي للتعليق، وفكّر في فيديو تفسيري قصير.",
    "environment": "اربط الحدث ببيانات المناخ وأثره على المنطقة العربية.",
    "culture": "ابحث عن زاوية إنسانية أو عربية، وراجع حقوق الصور قبل الاستخدام.",
    "sports": "جهّز الأرقام والإحصاءات، وتابع المواعيد القادمة.",
    "general": "تحقّق من المصدر الأصلي قبل البناء على القصة.",
}


GEMINI_FALLBACKS = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3-flash-preview"]


def gemini(prompt):
    """يجرب النموذج المحدد (GEMINI_MODEL إن وُجد) ثم بدائل حديثة، لأن جوجل توقف النماذج القديمة للمستخدمين الجدد."""
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        return None, "لم يُضبط مفتاح GEMINI_API_KEY — الإيجاز التحريري المكتوب بالذكاء الاصطناعي غير مفعّل"
    want = (os.environ.get("GEMINI_MODEL") or "").strip()
    models = list(dict.fromkeys(([want] if want and not re.match(r"gemini-(1|2)\.", want) else []) + GEMINI_FALLBACKS))
    last = None
    for model in models:
        try:
            r = HTTP.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                          params={"key": key}, timeout=180, json={"contents": [{"parts": [{"text": prompt}]}]})
            if r.status_code != 200:
                msg = ((r.json() if r.headers.get("content-type", "").startswith("application/json") else {}).get("error") or {}).get("message", str(r.status_code))
                last = f"{model}: {msg[:150]}"
                if r.status_code == 404 or any(k in msg.lower() for k in ("no longer available", "not found", "not supported")):
                    continue
                return None, f"فشل الاتصال بـ Gemini: {last}"
            parts = r.json()["candidates"][0]["content"]["parts"]
            return "".join(p.get("text", "") for p in parts), None
        except Exception as ex:
            last = f"{model}: {str(ex)[:150]}"
    return None, f"فشل الاتصال بـ Gemini: {last}"


BRIEF_PROMPT = """أنت رئيس تحرير منصة CAIRO GLOBE («صوت لمصر، وعين على العالم» — العالم من منظور عربي). اكتب «الإيجاز الصباحي للمحرر» بالعربية الصحفية الفصيحة، إجابةً عن سؤال واحد: لو كنت رئيس تحرير Cairo Globe اليوم، ما أهم 10 قصص يجب أن أتابعها، ولماذا، وما الذي ينبغي أن أجهز له خلال الـ24 ساعة المقبلة؟
القواعد الصارمة:
- اعتمد فقط على البيانات المرفقة بصيغة JSON. لا تضف أي معلومة أو رقم أو اسم أو تصريح غير موجود فيها.
- ابدأ بفقرة افتتاحية قصيرة بعنوان «صورة العالم اليوم» مبنية على القصص المرفقة فقط.
- ثم لكل قصة بالترتيب: عنوان عربي دقيق غير مبالغ فيه مع اسم التبويب بين قوسين، ثم البنود التالية كل في سطر: «لماذا تهم»، «لماذا تهم الجمهور العربي»، «زاوية Cairo Globe»، «ماذا نجهّز»، «ما يحتاج تحققًا»، «المصادر» (أسماء المصادر من البيانات مع روابطها).
- إذا كانت الثقة low فاذكر صراحةً أن المعلومات تحتاج تأكيدًا.
- لا تحوّل التوقعات إلى حقائق. افصل الخبر عن التحليل.
- اختم بقسم «جاهزية الـ24 ساعة المقبلة» من قائمة events فقط، مع التمييز بين المؤكد والمبدئي.
- استخدم Markdown بسيطًا (عناوين ## وفقرات). لا تذكر روابط غير موجودة في البيانات.
البيانات:
"""


def top_ten(clusters):
    """أهم 10 قصص دلوقتي: بتتحسب من جديد كل تشغيل، من آخر 12 ساعة، وبحد أقصى 3 من نفس التبويب."""
    picked, per_cat = [], Counter()
    lim = (NOW - timedelta(hours=12)).isoformat()
    for c in sorted(clusters, key=lambda c: -c["score"]):
        if per_cat[c["tab"]] >= 3 or c["last_seen"] < lim or (c["n_independent"] < 2 and not c.get("front")):
            continue
        picked.append(c)
        per_cat[c["tab"]] += 1
        if len(picked) == 10:
            break
    return [{"rank": i + 1, "id": c["id"], "title": c["title"], "title_ar": c["title_ar"], "category": c["categories"][0], "last_seen": c["last_seen"],
             "tab": c["tab"], "trust": c["trust"], "why": c["why"], "why_arab": c["why_arab"], "prepare": PREP.get(c["categories"][0], PREP["general"]),
             "countries": c["countries"], "score": c["score"], "sources": c["articles"][:4]} for i, c in enumerate(picked)]


def morning_briefing(clusters, upcoming, trends_rising, out, archive):
    cairo = CAIRO_NOW
    path = archive / "briefings" / f"{cairo:%Y-%m-%d}.json"
    force = os.environ.get("FORCE_BRIEFING") == "1"
    if path.exists() and not force:
        return json.load(open(path, encoding="utf-8"))
    if (cairo.hour, cairo.minute) < (6, 45) and not force:  # يُكتب أول تشغيل بعد 6:45 صباحًا بتوقيت القاهرة
        prev = sorted((archive / "briefings").glob("*.json"))
        return json.load(open(prev[-1], encoding="utf-8")) if prev else None
    picked, per_cat = [], Counter()
    if sum(1 for c in clusters if c["n_independent"] >= 2) < 5:  # بيانات غير كافية: لا نكتب إيجازًا ناقصًا
        prev = sorted((archive / "briefings").glob("*.json"))
        return json.load(open(prev[-1], encoding="utf-8")) if prev else None
    for c in sorted(clusters, key=lambda c: -c["score"]):
        if per_cat[c["tab"]] >= 3 or c["n_independent"] < 2:  # بحد أقصى 3 قصص من تبويب واحد
            continue
        picked.append(c)
        per_cat[c["tab"]] += 1
        if len(picked) == 10:
            break
    stories = [{"rank": i + 1, "id": c["id"], "title": c["title"], "title_ar": c["title_ar"], "category": c["categories"][0],
                "tab": c["tab"], "trust": c["trust"], "why": c["why"], "why_arab": c["why_arab"], "prepare": PREP.get(c["categories"][0], PREP["general"]),
                "countries": c["countries"], "score": c["score"], "sources": c["articles"][:4]} for i, c in enumerate(picked)]
    next24 = [e for e in upcoming if parse_dt(e["start"]) and parse_dt(e["start"]) <= NOW + timedelta(hours=24)]
    next24 = [e for e in next24 if e["kind"] != "holiday"][:15] + [e for e in next24 if e["kind"] == "holiday"][:10]
    payload = {"stories": [{k: s[k] for k in ("rank", "title", "title_ar", "category", "trust", "why", "why_arab", "countries")}
                           | {"tab": TAB_AR.get(s["tab"], s["tab"]), "sources": [{"source": a["source"], "title": a["title"], "url": a["url"]} for a in s["sources"]]} for s in stories],
               "events": [{k: e.get(k) for k in ("title", "title_ar", "start", "status", "status_note", "country")} for e in next24],
               "rising_trends": [t["term"] for t in trends_rising[:10]]}
    text, err = gemini(BRIEF_PROMPT + json.dumps(payload, ensure_ascii=False))
    brief = {"date": f"{cairo:%Y-%m-%d}", "generated_at": NOW.isoformat(), "question":
             "لو كنت رئيس تحرير Cairo Globe اليوم، ما أهم 10 قصص يجب أن أتابعها، ولماذا، وما الذي ينبغي أن أجهز له خلال الـ24 ساعة المقبلة؟",
             "stories": stories, "next_24h": next24, "rising_trends": trends_rising[:10],
             "ai_text": text, "ai_note": err or "كُتب بالذكاء الاصطناعي اعتمادًا على البيانات المجمعة فقط — راجعه قبل الاعتماد"}
    path.parent.mkdir(parents=True, exist_ok=True)
    json.dump(brief, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    return brief


# ---------------------------------------------------------------- الفيديوهات الأكثر انتشارًا (YouTube Data API — مجاني)
YT_API = "https://www.googleapis.com/youtube/v3/videos"
YT_FALLBACK_REGIONS = ["EG", "SA", "AE", "MA", "DZ", "IQ", "JO", "KW", "QA", "US", "GB", "FR", "DE", "ES", "TR", "IN", "ID", "JP", "KR", "BR", "MX", "NG"]
YT_NEWS_REGIONS = ["EG", "SA", "AE", "US", "GB", "FR", "IN"]   # قسم «أخبار وسياسة» (videoCategoryId=25)
YT_SKIP_CATS = {"20", "10"}   # 20 = ألعاب، 10 = موسيقى — مش أخبار ومش «متداول»
YT_PER_REGION = 10            # نحتفظ بأول 10 فيديوهات من كل دولة


def iso_dur(d):
    m = re.match(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", d or "")
    if not m:
        return None
    dd, h, mi, se = (int(x or 0) for x in m.groups())
    return dd * 86400 + h * 3600 + mi * 60 + se


def yt_regions(key, state):
    """كل الدول التي يتيح يوتيوب قائمة «الرائج» فيها (حوالي 110 دولة) — تُحدَّث مرة يوميًا."""
    c = state.get("yt_regions")
    if c and c.get("day") == f"{CAIRO_NOW:%Y-%m-%d}" and c.get("list"):
        return c["list"]
    try:
        r = requests.get("https://www.googleapis.com/youtube/v3/i18nRegions", params={"part": "snippet", "hl": "en", "key": key}, timeout=20)
        lst = [it["snippet"]["gl"] for it in r.json().get("items", []) if it.get("snippet", {}).get("gl")]
        if lst:
            state["yt_regions"] = {"day": f"{CAIRO_NOW:%Y-%m-%d}", "list": lst}
            return lst
    except Exception:
        pass
    return (c or {}).get("list") or YT_FALLBACK_REGIONS


def collect_videos(state):
    """أكثر فيديوهات يوتيوب رواجًا عالميًا وفي كل دولة متاحة + قسم الأخبار.
    يحتاج YOUTUBE_API_KEY (مجاني). الاستهلاك: حوالي 120 وحدة لكل تشغيل ≈ 5,800 من حصة 10,000 يوميًا."""
    key = os.environ.get("YOUTUBE_API_KEY")
    if not key:
        record("youtube", "YouTube — الأكثر رواجًا", "youtube", False, 0, "لم يُضبط مفتاح YOUTUBE_API_KEY في GitHub Secrets", None)
        return {"generated_at": NOW.isoformat(), "enabled": False, "videos": [], "regions": [], "by_region": {}}
    regions = yt_regions(key, state)
    vids, prev, by_region, failed = {}, state.get("yt_prev", {}), {}, []
    jobs = [(r, None) for r in regions] + [(r, "25") for r in YT_NEWS_REGIONS if r in regions]
    for region, cat in jobs:
        params = {"part": "snippet,statistics,contentDetails", "chart": "mostPopular", "regionCode": region, "maxResults": 50 if not cat else 25, "key": key}
        if cat:
            params["videoCategoryId"] = cat
        try:
            r = requests.get(YT_API, params=params, timeout=20)
            j = r.json()
            if r.status_code != 200:
                raise RuntimeError((j.get("error") or {}).get("message", r.status_code))
            items = j.get("items", [])
        except Exception as ex:
            failed.append(f"{region}{'/أخبار' if cat else ''}: {str(ex)[:60]}")
            if "quota" in str(ex).lower():
                break
            continue
        if not cat:
            by_region[region] = [v["id"] for v in items[:YT_PER_REGION]]
        items = [v for v in items if (v.get("snippet") or {}).get("categoryId") not in YT_SKIP_CATS]   # من غير ألعاب ولا أغاني
        for rank, v in enumerate(items, 1):
            sn, st = v.get("snippet", {}), v.get("statistics", {})
            d = vids.setdefault(v["id"], {
                "id": v["id"], "title": clean(sn.get("title")), "channel": sn.get("channelTitle"), "channel_id": sn.get("channelId"),
                "published": sn.get("publishedAt"), "lang": (sn.get("defaultAudioLanguage") or sn.get("defaultLanguage") or "")[:2],
                "thumb": ((sn.get("thumbnails") or {}).get("medium") or {}).get("url"), "duration": iso_dur((v.get("contentDetails") or {}).get("duration")),
                "views": int(st.get("viewCount", 0) or 0), "likes": int(st.get("likeCount", 0) or 0), "comments": int(st.get("commentCount", 0) or 0),
                "regions": {}, "news": False, "url": f"https://www.youtube.com/watch?v={v['id']}"})
            if cat:
                d["news"] = True
            else:
                d["regions"][region] = min(rank, d["regions"].get(region, 999))
    ok = len(by_region)
    record("youtube", f"YouTube — الأكثر رواجًا ({ok} من {len(regions)} دولة)", "youtube", ok > 0, len(vids),
           ("تعذّر: " + "؛ ".join(failed[:8])) if failed else None, None)
    now = NOW.timestamp()
    new_prev = {}
    for d in vids.values():
        p = prev.get(d["id"])
        if p and now - p[1] > 600 and d["views"] >= p[0]:
            d["views_per_hour"] = round((d["views"] - p[0]) / ((now - p[1]) / 3600))
        else:
            age_h = max((NOW - (parse_dt(d["published"]) or NOW)).total_seconds() / 3600, 1)
            d["views_per_hour"] = round(d["views"] / age_h)   # تقدير أولي: متوسط منذ النشر
            d["vph_estimated"] = True
        new_prev[d["id"]] = [d["views"], now]
        n = len(d["regions"])
        best = min(d["regions"].values()) if d["regions"] else 99
        d["spread"] = n
        d["score"] = round(n * 6 + max(0, 51 - best) * 0.5 + math.log10(d["views"] + 10) * 4 + math.log10(d["views_per_hour"] + 10) * 6, 1)
        d["arab"] = any(CBY.get(k, {}).get("arab") for k in d["regions"])
        d["regions"] = [{"code": k, "rank": v} for k, v in sorted(d["regions"].items(), key=lambda kv: kv[1])]
    state["yt_prev"] = new_prev
    ranked = sorted(vids.values(), key=lambda d: -d["score"])
    keep = {i for ids in by_region.values() for i in ids} | {d["id"] for d in ranked[:300]} | {d["id"] for d in ranked if d["news"]}
    out = [d for d in ranked if d["id"] in keep]
    return {"generated_at": NOW.isoformat(), "enabled": True, "videos": out, "regions": sorted(by_region), "by_region": by_region,
            "news_regions": YT_NEWS_REGIONS, "total_seen": len(vids)}


# ---------------------------------------------------------------- استوديو المحتوى
NUM_RE = re.compile(r"(\d[\d,.]*\s*(%|٪|percent|million|billion|trillion|مليون|مليار|تريليون|ألف|آلاف|ألفًا|دولار|جنيه|يورو|\$|bn|m\b))", re.I)
ABROAD_TERMS = ["egyptian", "arab", "مصري", "مصرية", "عربي", "عربية", "سعودي", "إماراتي", "مغربي", "أردني", "لبناني", "سوداني", "تونسي", "جزائري", "عراقي", "سوري", "فلسطيني",
                "saudi", "emirati", "moroccan", "jordanian", "lebanese", "sudanese", "tunisian", "algerian", "iraqi", "syrian", "palestinian"]

STUDIO_PROMPT = """أنت محرر في منصة CAIRO GLOBE («صوت لمصر، وعين على العالم»). من قصص اليوم المرفقة فقط (لا تضف أي معلومة أو رقم أو اسم غير موجود فيها) أعد JSON فقط بالمفاتيح:
"explain": أهم 3 قصص بصيغة سؤال وجواب مبسط يصلح لفيديو قصير مدته دقيقة: قائمة عناصر {"story_id","title","qa":[{"q","a"}]} من 3 إلى 4 أسئلة لكل قصة.
"questions": 3 أسئلة تفاعلية محايدة للجمهور على صفحات Cairo Globe: قائمة {"story_id","question"} (لا أسئلة منحازة أو تحريضية).
"video_ideas": 4 أفكار ريلز/تيك توك/شورتس: قائمة {"story_id","idea","hook" (الجملة الافتتاحية على الشاشة),"scenes":[تسلسل مشاهد قصير يعتمد على صور وفيديوهات صحفية حقيقية مرخصة فقط]}.
"opinion": 4 موضوعات لمقالات رأي: قائمة {"story_id","topic","central_question","why"}.
استخدم story_id كما هو في البيانات. العربية الصحفية السليمة. لا علامات تعجب.
القصص:
"""


def on_this_day(clusters):
    out = []
    m, d = CAIRO_NOW.month, CAIRO_NOW.day
    for lang in ("ar", "en"):
        try:
            r = get_feed(f"https://{lang}.wikipedia.org/api/rest_v1/feed/onthisday/events/{m:02d}/{d:02d}", timeout=20)
            evs = r.json().get("events", [])
            record("onthisday-" + lang, f"في مثل هذا اليوم — Wikipedia ({lang})", "wikipedia", bool(evs), len(evs), None, r.url)
        except Exception as ex:
            record("onthisday-" + lang, f"في مثل هذا اليوم — Wikipedia ({lang})", "wikipedia", False, 0, ex, None)
            continue
        for e in evs:
            txt = e.get("text", "")
            cs = countries_in(txt)
            scope = "egypt" if "EG" in cs else "arab" if any(CBY.get(k, {}).get("arab") for k in cs) else "world"
            pages = e.get("pages") or []
            url = (pages[0].get("content_urls", {}).get("desktop", {}).get("page") if pages else None)
            if not url:
                continue
            link = next((c for c in clusters[:300] if set(c["countries"]) & set(cs)), None)
            out.append({"year": e.get("year"), "text": txt, "lang": lang, "scope": scope, "url": url, "source": f"Wikipedia ({lang})",
                        "countries": cs, "linked_story": {"id": link["id"], "title": link["title_ar"] or link["title"]} if link else None})
    order = {"egypt": 0, "arab": 1, "world": 2}
    out.sort(key=lambda x: (order[x["scope"]], -(x["year"] or 0)))
    eg = [x for x in out if x["scope"] == "egypt"][:6]
    ar = [x for x in out if x["scope"] == "arab"][:6]
    wd = [x for x in out if x["scope"] == "world"][:8]
    return eg + ar + wd


def content_studio(clusters, window, out, archive, state):
    day = f"{CAIRO_NOW:%Y-%m-%d}"
    path = archive / "studio" / f"{day}.json"
    daily = json.load(open(path, encoding="utf-8")) if path.exists() else None
    # يُحدَّث كل تشغيل: مصر في عيون العالم (آخر 24 ساعة، ولو أقل من 15 مادة نكمّل لحد 48)، عرب ومصريون في الخارج، رقم اليوم
    eyes = [a for a in window if "EG" in (a.get("_countries") or []) and a.get("lang") != "ar" and a.get("pub_country") not in ("EG", "")
            and not CBY.get(a.get("pub_country"), {}).get("arab")]
    lim = lambda h: (NOW - timedelta(hours=h)).isoformat()
    day_eyes = [a for a in eyes if a["published"] >= lim(24)]
    eyes = day_eyes if len(day_eyes) >= 15 else [a for a in eyes if a["published"] >= lim(48)]
    seen, eyes_out = set(), []
    for a in sorted(eyes, key=lambda a: a["published"], reverse=True):
        k = re.sub(r"\W+", "", a["title"].lower())[:80]
        if a["url"] in seen or k in seen:
            continue
        seen.update({a["url"], k})
        eyes_out.append({k: a.get(k) for k in ("title", "url", "source", "domain", "lang", "pub_country", "published")})
        if len(eyes_out) >= 80:
            break
    abroad = []
    for c in clusters[:800]:
        text = " ".join(a["title"] for a in c["articles"]).lower()
        if "achievement" in c["labels"] and any(t in text for t in ABROAD_TERMS):
            abroad.append({"id": c["id"], "title": c["title_ar"] or c["title"], "orig": c["title"], "countries": c["countries"], "trust": c["trust"],
                           "sources": [{"source": a["source"], "url": a["url"]} for a in c["articles"][:3]]})
        if len(abroad) >= 20:
            break
    numbers = []
    for c in clusters[:200]:
        for a in c["articles"][:3]:
            m = NUM_RE.search(a["title"])
            if m:
                numbers.append({"number": m.group(1).strip(), "title": a["title"], "url": a["url"], "source": a["source"], "story_id": c["id"], "lang": a["lang"]})
                break
        if len(numbers) >= 15:
            break
    if daily is None and (CAIRO_NOW.hour, CAIRO_NOW.minute) >= (6, 45) or (daily is None and os.environ.get("FORCE_BRIEFING") == "1"):
        top = [c for c in clusters if c["n_independent"] >= 2][:15] or clusters[:15]
        payload = [{"story_id": c["id"], "title": c["title_ar"] or c["title"], "orig_title": c["title"], "tab": TAB_AR.get(c["tab"]),
                    "summary": c["summary"][:300], "sources": [a["source"] for a in c["articles"][:4]]} for c in top]
        text, err = gemini(STUDIO_PROMPT + json.dumps(payload, ensure_ascii=False))
        ai = {}
        if text:
            try:
                ai = json.loads(re.sub(r"^```(json)?|```$", "", text.strip(), flags=re.M).strip())
            except Exception:
                err = "تعذّرت قراءة رد Gemini"
        daily = {"date": day, "generated_at": NOW.isoformat(), "on_this_day": on_this_day(clusters),
                 "explain": ai.get("explain", []), "questions": ai.get("questions", []), "video_ideas": ai.get("video_ideas", []),
                 "opinion": ai.get("opinion", []), "ai_note": err or "مولّد بالذكاء الاصطناعي من قصص اليوم فقط — راجعه قبل الاستخدام"}
        path.parent.mkdir(parents=True, exist_ok=True)
        json.dump(daily, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    return {"generated_at": NOW.isoformat(), "daily": daily, "egypt_world_eyes": eyes_out, "arabs_abroad": abroad, "number_of_day": numbers}



# ---------------------------------------------------------------- «اللي فاتنا» + مراقبة المنافسين
OUR_FEED = "https://cairoglobe.com/rss.xml"
COMPETITORS = {"youm7.com": "اليوم السابع", "masrawy.com": "مصراوي", "almasryalyoum.com": "المصري اليوم", "cairo24.com": "القاهرة 24",
               "elwatannews.com": "الوطن", "shorouknews.com": "الشروق", "ahram.org.eg": "الأهرام", "dostor.org": "الدستور", "vetogate.com": "فيتو",
               "akhbarelyom.com": "أخبار اليوم", "alwafd.news": "الوفد", "skynewsarabia.com": "سكاي نيوز عربية", "aljazeera.net": "الجزيرة نت",
               "alarabiya.net": "العربية", "bbc.com": "بي بي سي", "arabic.cnn.com": "سي إن إن بالعربية", "independentarabia.com": "إندبندنت عربية", "aawsat.com": "الشرق الأوسط",
               "rt.com": "آر تي", "france24.com": "فرانس 24", "alaraby.co.uk": "العربي الجديد", "masrawy.net": "مصراوي"}


def mtok(text):
    """توكنز للمقارنة: نشيل حروف العطف والجر الملزوقة في أول الكلمة."""
    out = set()
    for w in tokens(text):
        if re.match(r"[\u0600-\u06FF]", w) and len(w) > 4 and w[0] in "وبلف":
            w = w[1:]
        out.add(w)
    return out


def same_story(a, b):
    if not a or not b:
        return 0.0
    inter = len(a & b)
    return inter / max(1, min(len(a), len(b))) if inter >= 3 else 0.0


def fetch_ours():
    items = []
    try:
        feed = feedparser.parse(get(OUR_FEED).content)
        for e in feed.entries[:200]:
            t = clean(e.get("title"))
            if t:
                items.append({"title": t, "url": e.get("link"), "published": (parse_dt(e.get("published") or e.get("updated")) or NOW).isoformat(),
                              "section": clean((e.get("tags") or [{}])[0].get("term", "")) if e.get("tags") else ""})
        record("cairoglobe", "موقع كايرو جلوب (المنشور عندنا)", "site", bool(items), len(items), None if items else "الـ RSS فاضي", OUR_FEED)
    except Exception as ex:
        record("cairoglobe", "موقع كايرو جلوب (المنشور عندنا)", "site", False, 0, ex, OUR_FEED)
    return items


def missed_report(clusters, window):
    ours = fetch_ours()
    for o in ours:
        o["_t"] = mtok(o["title"])
    def match(title):
        t = mtok(title); best, bo = 0.0, None
        for o in ours:
            sc = same_story(t, o["_t"])
            if sc > best:
                best, bo = sc, o
        return (bo if best >= 0.34 else None), round(best, 2)
    since = NOW - timedelta(hours=24)
    top = [c for c in clusters if (parse_dt(c["last_seen"]) or NOW) >= since][:150]
    have, missed = [], []
    for c in top:
        title = c.get("title_ar") or c["title"]
        o, sc = None, 0
        for t_ in [title] + [a["title"] for a in c["articles"][:6] if a.get("lang") == "ar"]:
            o2, sc2 = match(t_)
            if o2 and sc2 > sc:
                o, sc = o2, sc2
        row = {"id": c["id"], "title": title, "score": round(c["score"]), "n_sources": c.get("n_independent", 0), "tab": c.get("tab"),
               "first_seen": c["first_seen"], "sources": [{"source": a["source"], "url": a["url"]} for a in c["articles"][:4]]}
        if o:
            row["ours"] = {"title": o["title"], "url": o["url"], "published": o["published"]}; have.append(row)
        else:
            missed.append(row)
    comp = {}
    for a in window:
        dom = a.get("domain") or ""; key = next((d for d in COMPETITORS if dom == d or dom.endswith("." + d)), None)
        if not key or (parse_dt(a["published"]) or NOW) < since:
            continue
        d = comp.setdefault(key, {"name": COMPETITORS[key], "domain": key, "last24": 0, "last1": 0, "missed": [], "_seen": set()})
        d["last24"] += 1
        if (parse_dt(a["published"]) or NOW) >= NOW - timedelta(hours=1):
            d["last1"] += 1
        o, sc = match(a["title"])
        if not o and len(d["missed"]) < 25:
            k = frozenset(list(mtok(a["title"]))[:6])
            if k not in d["_seen"]:
                d["_seen"].add(k); d["missed"].append({"title": a["title"], "url": a["url"], "published": a["published"]})
    for d in comp.values():
        d.pop("_seen", None)
    return {"generated_at": NOW.isoformat(), "ours_count": len(ours), "ours": [{k: o[k] for k in ("title", "url", "published", "section")} for o in ours[:60]],
            "missed": missed[:80], "have": have[:80], "competitors": sorted(comp.values(), key=lambda d: -d["last24"]), "feed": OUR_FEED}


# ---------------------------------------------------------------- فيديوهات متداولة على السوشيال (من تغطية الأخبار)
VIRAL_RE = re.compile(r"(فيديو متداول|مقطع متداول|فيديو (منتشر|يثير|أثار|يشعل|أشعل)|مقطع (منتشر|يثير|أثار)|انتشر (فيديو|مقطع)|يتداول(ه|ها)? (رواد|مستخدمو|نشطاء)|تداول(ه|ها)? (رواد|مستخدمو|نشطاء)|(يشعل|أشعل|يجتاح|اجتاح|تصدر|يتصدر) (مواقع|منصات) التواصل|مواقع التواصل الاجتماعي|السوشيال ميديا|السوشيال|تريند|ترند|تيك ?توك|\bviral\b|goes viral|went viral|caught on (camera|video)|tiktok|se volvió viral|es viral|devenu viral)", re.I)
VIRAL_NOT = re.compile(r"(تداولات|الأكثر تداول|البورصة|بورصة|الأسهم|أهداف|ملخص|ركلة جزاء|تقنية الفيديو)", re.I)
PLATFORM_RE = [("تيك توك", re.compile(r"تيك ?توك|tiktok", re.I)), ("إنستجرام", re.compile(r"إنستجرام|انستجرام|انستغرام|instagram", re.I)),
               ("فيسبوك", re.compile(r"فيسبوك|فيس بوك|facebook", re.I)), ("إكس", re.compile(r"\bإكس\b|تويتر|twitter|\bon x\b", re.I)), ("يوتيوب", re.compile(r"يوتيوب|youtube", re.I))]


def viral_report(window):
    since = NOW - timedelta(hours=36); rows, seen = [], set()
    for a in window:
        txt = a["title"] + " " + a.get("summary", "")
        if (parse_dt(a["published"]) or NOW) < since or not VIRAL_RE.search(txt) or VIRAL_NOT.search(a["title"]):
            continue
        k = frozenset(list(mtok(a["title"]))[:6])
        if k in seen:
            continue
        seen.add(k)
        plats = [n for n, rx in PLATFORM_RE if rx.search(txt)]
        rows.append({"title": a["title"], "url": a["url"], "source": a["source"], "published": a["published"], "lang": a["lang"],
                     "country": (a.get("_countries") or [a.get("pub_country")])[0] if (a.get("_countries") or a.get("pub_country")) else "",
                     "pub_country": a.get("pub_country"), "platforms": plats, "image": a.get("image")})
    rows.sort(key=lambda r: r["published"], reverse=True)
    return rows[:250]


# ---------------------------------------------------------------- أداء صفحاتنا (Meta) + أحسن وقت للنشر
def meta_performance(state):
    """يشتغل لو اتحط في GitHub Secrets: META_PAGE_TOKEN و META_PAGE_ID (واختياري IG_USER_ID). مرة كل ساعة."""
    tok, page, ig = os.environ.get("META_PAGE_TOKEN"), os.environ.get("META_PAGE_ID"), os.environ.get("IG_USER_ID")
    cache = state.get("perf_cache")
    if not tok or not page:
        return {"enabled": False, "note": "اربط فيسبوك وإنستجرام: حط META_PAGE_TOKEN و META_PAGE_ID (و IG_USER_ID) في GitHub Secrets"}
    if cache and (NOW - parse_dt(cache["generated_at"])).total_seconds() < 3500:
        return cache
    G = "https://graph.facebook.com/v21.0/"
    out = {"enabled": True, "generated_at": NOW.isoformat(), "facebook": [], "instagram": [], "hours": {}, "errors": []}
    hours = Counter(); eng_by_h = defaultdict(list)
    try:
        r = requests.get(G + page + "/posts", params={"fields": "message,created_time,permalink_url,shares,reactions.summary(true),comments.summary(true)", "limit": 100, "access_token": tok}, timeout=30).json()
        for p in r.get("data", []):
            e = (p.get("reactions", {}).get("summary", {}).get("total_count", 0) + p.get("comments", {}).get("summary", {}).get("total_count", 0) + (p.get("shares") or {}).get("count", 0))
            t = parse_dt(p["created_time"]).astimezone(CAIRO_TZ)
            out["facebook"].append({"text": (p.get("message") or "")[:140], "time": p["created_time"], "url": p.get("permalink_url"), "engagement": e})
            eng_by_h[(t.weekday(), t.hour)].append(e)
        if "error" in r:
            out["errors"].append("فيسبوك: " + r["error"].get("message", ""))
    except Exception as ex:
        out["errors"].append(f"فيسبوك: {ex}")
    if ig:
        try:
            r = requests.get(G + ig + "/media", params={"fields": "caption,timestamp,permalink,like_count,comments_count,media_type", "limit": 100, "access_token": tok}, timeout=30).json()
            for p in r.get("data", []):
                e = p.get("like_count", 0) + p.get("comments_count", 0); t = parse_dt(p["timestamp"]).astimezone(CAIRO_TZ)
                out["instagram"].append({"text": (p.get("caption") or "")[:140], "time": p["timestamp"], "url": p.get("permalink"), "engagement": e, "type": p.get("media_type")})
                eng_by_h[(t.weekday(), t.hour)].append(e)
            on = requests.get(G + ig + "/insights", params={"metric": "online_followers", "period": "lifetime", "access_token": tok}, timeout=30).json()
            vals = (((on.get("data") or [{}])[0].get("values") or [{}])[-1].get("value") or {})
            for h, v in vals.items():
                hours[(int(h) + 2) % 24] += v     # UTC → القاهرة
        except Exception as ex:
            out["errors"].append(f"إنستجرام: {ex}")
    best = sorted(((sum(v) / len(v), k) for k, v in eng_by_h.items() if v), reverse=True)[:6]
    out["best_slots"] = [{"day": k[0], "hour": k[1], "avg_engagement": round(a)} for a, k in best]
    out["online_hours"] = [{"hour": h, "followers": v} for h, v in sorted(hours.items())]
    for k in ("facebook", "instagram"):
        out[k] = sorted(out[k], key=lambda x: -x["engagement"])[:20]
    state["perf_cache"] = out
    return out


# ---------------------------------------------------------------- التشغيل
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="site/data")
    ap.add_argument("--state", default="state")
    ap.add_argument("--archive", default="archive")
    args = ap.parse_args()
    out, st, archive = Path(args.out), Path(args.state), Path(args.archive)
    for p in (out, st, archive):
        p.mkdir(parents=True, exist_ok=True)
    cfg = json.load(open(HERE / "sources.json", encoding="utf-8"))
    state = json.load(open(st / "state.json", encoding="utf-8")) if (st / "state.json").exists() else {}
    window = json.load(open(st / "window.json", encoding="utf-8")) if (st / "window.json").exists() else []

    t0 = time.time()
    new = []
    first = "undated" not in state
    UNDATED.update(state.get("undated", {}))
    KNOWN_SRC.update(state.get("known_src", []))
    from concurrent.futures import ThreadPoolExecutor
    # المصادر اللي فشلت 4 مرات ورا بعض بتستريح، وبتتجرب تاني كل 12 تشغيل (عشان التشغيل يفضل سريع)
    fails = state.setdefault("rss_fail", {}); run_n = state.get("run_n", 0) + 1; state["run_n"] = run_n
    gn_last = state.setdefault("gn_last", {})
    # المصدر اللي الـ RSS بتاعه مش شغال (4 مرات ورا بعض) بيتجاب بداله من Google News بنفس موقعه (site:)
    # ومصادر Google News بتتقسم على 3 دفعات (كل دفعة كل 3 تشغيلات = كل نص ساعة) عشان جوجل ما يحظرناش
    def via_gn(s):
        if "news.google.com" in s["url"]:
            return s
        if fails.get(s["id"], 0) >= 4 and run_n % 12 != 0:
            return {**s, "url": gn_site_url(domain_of(s["url"]), s.get("lang", "en")), "_fallback": True}
        return s
    plan = [via_gn(s) for s in cfg["rss"]]
    bucket = lambda s: sum(map(ord, s["id"])) % 3 == run_n % 3
    active, skipped = [], []
    for s in plan:
        (active if ("news.google.com" not in s["url"] or bucket(s)) else skipped).append(s)
    for s in skipped:
        n = gn_last.get(s["id"], -1)
        record(s["id"], s["name"], "rss", n != 0, max(n, 0), None if n != 0 else "مفيش أخبار في آخر تحديث", s["url"])
    with ThreadPoolExecutor(max_workers=24) as pool:
        for s, items in zip(active, pool.map(fetch_rss, active)):
            new += items
            if "news.google.com" in s["url"]:
                gn_last[s["id"]] = len(items)
            if not s.get("_fallback"):
                fails[s["id"]] = 0 if items else fails.get(s["id"], 0) + 1
    log(f"الخلاصات المباشرة: {len(new)} مادة في {time.time() - t0:.0f} ثانية")
    with ThreadPoolExecutor(max_workers=2) as pool:      # جهتين مختلفتين، فبيشتغلوا مع بعض من غير ما نزوّد الضغط على أي واحدة
        jobs = [pool.submit(collect_google_news, cfg, state), pool.submit(collect_gdelt, cfg, state)]
        for j in jobs:
            new += j.result()
    log(f"جُمعت {len(new)} مادة في {time.time() - t0:.0f} ثانية")

    seen = {a["url"] for a in window}
    fronts = defaultdict(dict)
    for a in new:
        if a.get("front"):
            fronts[a["url"]].update(a["front"])
    for a in window:                       # خبر محفوظ عندنا ولسه في الصدارة: نحدّث ترتيبه
        if a["url"] in fronts:
            a["front"] = {**(a.get("front") or {}), **fronts[a["url"]]}
    new = [a for a in new if not re.match(r"^[-–|•]\s", a.get("title") or "-")]     # عناوين فاضية فيها اسم المصدر بس
    for a in new:
        if a["url"] in fronts:
            a["front"] = dict(fronts[a["url"]])
        if a.get("url") and a.get("title") and a["url"] not in seen:
            seen.add(a["url"])
            window.append(a)
    if first:   # أول تشغيل بالنظام الجديد: مواد الذاكرة القديمة ممكن يكون تاريخها غلط، فنبدأ بالمواد المؤرّخة من جديد
        window = [a for a in new if a.get("url") and a.get("title")]
        window = list({a["url"]: a for a in window}.values())
    cutoff = (NOW - timedelta(hours=WINDOW_HOURS)).isoformat()
    window = [a for a in window if a["published"] >= cutoff and a["published"] <= (NOW + timedelta(hours=1)).isoformat()]
    window = sorted(window, key=lambda a: a["published"], reverse=True)[:9000]

    for a in window:
        txt = a["title"] + " " + a.get("summary", "")
        a["_tok"] = tokens(a["title"])
        a["_countries"] = countries_in(txt)
        a["_cats"] = categorize(txt)

    clusters = []
    for grp in build_clusters(window):
        c = score_cluster(grp)
        text = " ".join(a["title"] + " " + a.get("summary", "") for a in grp["arts"][:10])
        c.update(assign_tabs(c, text))
        hints = Counter(a.get("tab_hint") for a in grp["arts"] if a.get("tab_hint"))
        if hints and c["categories"][0] in ("general", "humanitarian", "environment"):
            h = hints.most_common(1)[0][0]
            if h in TAB_AR and h not in ("egypt", "world"):
                c["tab"] = h
                c["tabs"] = [h] + [x for x in c["tabs"] if x != h]
        clusters.append(c)
    clusters = sorted(clusters, key=lambda c: -c["score"])
    upcoming = events(state)
    rising, declining, expected = rising_terms(window, upcoming)
    wiki = wikipedia_top(cfg["wikipedia_langs"], state)
    if state.get("run_n", 0) % 3 == 1 or not state.get("gtr_cache"):
        state["gtr_cache"] = google_trends(cfg["google_trends_geos"])
    gtr = state["gtr_cache"]
    under_radar = [c for c in clusters if c["n_independent"] <= 2 and c["score"] >= 25 and
                   (set(c["labels"]) & {"watch", "achievement"})][:20]

    # فهرس الدول
    cidx = {}
    for c in clusters[:1500]:
        for k in c["countries"]:
            d = cidx.setdefault(k, {"count": 0, "stories": defaultdict(list)})
            d["count"] += 1
            if len(d["stories"][c["categories"][0]]) < 8:
                d["stories"][c["categories"][0]].append(c["id"])
    for e in upcoming:
        if e.get("country") and e["country"] in cidx:
            cidx[e["country"]].setdefault("events", []).append(e["id"])

    brief = morning_briefing(clusters, upcoming, rising, out, archive)

    # أرشيف اليوم السابق (يُكتب مرة واحدة)
    yday = (CAIRO_NOW - timedelta(days=1)).strftime("%Y-%m-%d")
    ap_ = archive / "days" / f"{yday}.json"
    if not ap_.exists():
        day = [c for c in clusters if parse_dt(c["first_seen"]).astimezone(CAIRO_TZ).strftime("%Y-%m-%d") == yday][:300]
        if day:
            ap_.parent.mkdir(parents=True, exist_ok=True)
            json.dump([{k: c[k] for k in ("id", "title", "title_ar", "summary", "categories", "countries", "trust", "score", "n_independent", "first_seen")}
                       | {"articles": c["articles"][:5]} for c in day], open(ap_, "w", encoding="utf-8"), ensure_ascii=False)

    top = clusters[:400]
    live = top_ten(clusters)
    if brief:
        brief = {**brief, "live": {"generated_at": NOW.isoformat(), "stories": live,
                                   "next_24h": [e for e in upcoming if e["kind"] != "holiday" and parse_dt(e["start"]) and parse_dt(e["start"]) <= NOW + timedelta(hours=24)][:15]}}
    ids = {c["id"] for c in top} | {c["id"] for c in under_radar} | {s["id"] for s in live}
    ids |= {c["id"] for c in clusters if min(c["front"].values(), default=99) <= 15}      # أي خبر في أول 15 في صدارة أي دولة لازم يظهر
    ids |= {c["id"] for c in sorted(clusters, key=lambda c: c["last_seen"], reverse=True) if c["n_independent"] >= 2 and c["age_hours"] <= 3}
    for tb in TAB_AR:  # ضمان وجود أهم 40 قصة لكل تبويب في ملف اللوحة
        ids |= {c["id"] for c in [c for c in clusters if tb in c["tabs"]][:40]}
    for rg in REGION_ORDER:
        ids |= {c["id"] for c in [c for c in clusters if "world" in c["tabs"] and c.get("region") == rg][:20]}
    for sb in ("entrepreneurship", "universities"):
        ids |= {c["id"] for c in [c for c in clusters if sb in c.get("sci_sub", [])][:20]}
    studio = content_studio(clusters, window, out, archive, state)
    W = lambda name, obj: json.dump(obj, open(out / name, "w", encoding="utf-8"), ensure_ascii=False)
    W("stories.json", {"generated_at": NOW.isoformat(), "stories": [c for c in clusters if c["id"] in ids]})
    W("trends.json", {"generated_at": NOW.isoformat(), "rising": rising, "declining": declining, "expected": expected,
                      "under_radar": [c["id"] for c in under_radar], "wikipedia": wiki, "google_trends": gtr})
    W("events.json", {"generated_at": NOW.isoformat(), "events": upcoming})
    W("countries_index.json", {"generated_at": NOW.isoformat(),
                               "countries": {k: {"count": v["count"], "stories": dict(v["stories"]), "events": v.get("events", [])} for k, v in cidx.items()}})
    ok = sum(1 for h in health if h["ok"])
    try:
        off = [h for h in health if str(h.get("id", "")).startswith(("gov-", "def-", "gn-"))]
        log(f"المصادر الرسمية: {sum(1 for h in off if h.get('ok'))}/{len(off)} شغالة")
        for h in off:
            if not h.get("ok"): log(f"  ✗ {h.get('name')} — {str(h.get('error'))[:80]}")
        log(f"كل المصادر: {ok}/{len(health)} شغالة")
    except Exception:
        pass
    W("health.json", {"generated_at": NOW.isoformat(), "ok": ok, "total": len(health), "sources": health,
                      "window_articles": len(window), "languages": Counter(a["lang"] for a in window).most_common(),
                      "pub_countries": len({a.get("pub_country") for a in window if a.get("pub_country")}),
                      "gdelt_rotation_index": state.get("gdelt_country_idx", 0), "run_seconds": round(time.time() - t0)})
    if brief:
        W("briefing.json", brief)
    W("studio.json", studio)
    if state.get("run_n", 0) % 3 == 1 or not state.get("videos_cache"):
        state["videos_cache"] = collect_videos(state)   # يوتيوب كل نص ساعة بس عشان الحصة اليومية
    W("videos.json", state["videos_cache"])
    W("missed.json", missed_report(clusters, window))
    W("viral.json", {"generated_at": NOW.isoformat(), "items": viral_report(window)})
    W("performance.json", meta_performance(state))
    W("archive_index.json", {"studio": sorted(p.stem for p in (archive / "studio").glob("*.json")) if (archive / "studio").exists() else [],
                             "days": sorted(p.stem for p in (archive / "days").glob("*.json")) if (archive / "days").exists() else [],
                             "briefings": sorted(p.stem for p in (archive / "briefings").glob("*.json")) if (archive / "briefings").exists() else []})

    for a in window:
        for k in ("_tok", "_countries", "_cats"):
            a.pop(k, None)
    keep = (NOW - timedelta(days=30)).isoformat()
    state["undated"] = dict(sorted(((k, v) for k, v in UNDATED.items() if v >= keep), key=lambda x: x[1])[-60000:])
    state["known_src"] = sorted(KNOWN_SRC | SEEN_SRC)
    json.dump(window, open(st / "window.json", "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(state, open(st / "state.json", "w", encoding="utf-8"), ensure_ascii=False)
    log(f"تم: {len(clusters)} قصة، {len(rising)} ترند صاعد، {len(upcoming)} حدث قادم، مصادر سليمة {ok}/{len(health)}")
    if ok == 0:
        sys.exit("فشلت كل المصادر — راجع الاتصال")


if __name__ == "__main__":
    main()
