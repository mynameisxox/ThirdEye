from fastapi import FastAPI, HTTPException, Path, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os
import threading
import time
from collections import OrderedDict
from contextlib import asynccontextmanager, contextmanager
from functools import wraps

import psycopg2
from psycopg2.pool import ThreadedConnectionPool

load_dotenv()

from app.scheduler import start_scheduler, stop_scheduler  # noqa: E402 (needs the .env loaded)


# ---------------------------------------------------------------------------
# Settings, from the environment (see CONTRIBUTING.md)
# ---------------------------------------------------------------------------

# Connections the API keeps open at most; requests beyond that wait for one.
DB_POOL_MAX = int(os.getenv("DB_POOL_MAX", "10"))
# How long a request waits for a free connection before a 503.
DB_POOL_WAIT = float(os.getenv("DB_POOL_WAIT", "10"))
# Every visitor sees the same data: answers are reused for this many seconds.
CACHE_TTL = float(os.getenv("CACHE_TTL", "30"))
CACHE_SIZE = 512
# Sites allowed to call the API from a browser, comma-separated.
CORS_ORIGINS = [o.strip() for o in os.getenv(
    "CORS_ORIGINS", "https://third-eye.online,http://localhost:5173").split(",") if o.strip()]
# /docs, /redoc and /openapi.json: off unless API_DOCS=1.
API_DOCS = os.getenv("API_DOCS") == "1"

MAX_LIMIT = 500  # the most rows a list endpoint returns (the news tracker asks for 500)


# ---------------------------------------------------------------------------
# Database: a fixed pool of connections, shared by the request threads
# ---------------------------------------------------------------------------

_pool: ThreadedConnectionPool | None = None
_pool_lock = threading.Lock()
# ThreadedConnectionPool raises when all its connections are taken instead of
# waiting: this semaphore makes requests queue for one instead.
_slots = threading.BoundedSemaphore(DB_POOL_MAX)


def _get_pool() -> ThreadedConnectionPool:
    global _pool
    with _pool_lock:
        if _pool is None:
            _pool = ThreadedConnectionPool(
                1, DB_POOL_MAX,
                host=os.getenv("DB_HOST"),
                port=os.getenv("DB_PORT"),
                user=os.getenv("DB_USER"),
                password=os.getenv("DB_PASSWORD"),
                dbname=os.getenv("DB_NAME"),
                connect_timeout=10,
            )
        return _pool


def _live_connection(pool: ThreadedConnectionPool):
    """A pooled connection that still works: one the database dropped (a restart…)
    is closed and replaced, so it never fails a request."""
    for _ in range(DB_POOL_MAX + 1):
        conn = pool.getconn()
        try:
            with conn.cursor() as cursor:
                cursor.execute("SELECT 1")
            conn.rollback()
            return conn
        except psycopg2.OperationalError:
            pool.putconn(conn, close=True)
    raise psycopg2.OperationalError("no working database connection")


@contextmanager
def db_cursor():
    """A cursor on a pooled connection, given back to the pool afterwards."""
    if not _slots.acquire(timeout=DB_POOL_WAIT):
        raise HTTPException(status_code=503, detail="Server busy, try again shortly")
    try:
        try:
            pool = _get_pool()
            conn = _live_connection(pool)
        except psycopg2.OperationalError:
            raise HTTPException(status_code=503, detail="Database unavailable")
        broken = False
        try:
            with conn.cursor() as cursor:
                yield cursor
        except psycopg2.Error:
            broken = True
            raise
        finally:
            if not broken and not conn.closed:
                try:
                    conn.rollback()  # ends the read transaction psycopg2 opened
                except psycopg2.Error:
                    broken = True
            # A broken connection (database restarted…) is closed, not reused.
            pool.putconn(conn, close=broken or bool(conn.closed))
    finally:
        _slots.release()


def _close_pool() -> None:
    global _pool
    with _pool_lock:
        if _pool is not None:
            _pool.closeall()
            _pool = None


# ---------------------------------------------------------------------------
# Cache: the same answer for everyone for CACHE_TTL seconds
# ---------------------------------------------------------------------------

def cached(func):
    """Reuse a function's result for CACHE_TTL seconds, per set of arguments.
    At most CACHE_SIZE answers are kept, the oldest dropped first."""
    entries: OrderedDict = OrderedDict()
    lock = threading.Lock()

    @wraps(func)
    def wrapper(*args, **kwargs):
        key = (args, tuple(sorted(kwargs.items())))
        now = time.monotonic()
        with lock:
            hit = entries.get(key)
            if hit and now - hit[0] < CACHE_TTL:
                return hit[1]
        value = func(*args, **kwargs)
        with lock:
            entries[key] = (now, value)
            entries.move_to_end(key)
            while len(entries) > CACHE_SIZE:
                entries.popitem(last=False)
        return value
    return wrapper


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    start_scheduler()
    yield
    stop_scheduler()
    _close_pool()


app = FastAPI(
    lifespan=lifespan,
    docs_url="/docs" if API_DOCS else None,
    redoc_url="/redoc" if API_DOCS else None,
    openapi_url="/openapi.json" if API_DOCS else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,  # the API has no cookies nor logins
    allow_methods=["GET"],
)


# ---------------------------------------------------------------------------
# Tension indexes
# ---------------------------------------------------------------------------

PERIODS = {
    "15min": "15 minutes",
    "1h":    "1 hour",
    "1d":    "1 day",
    "1w":    "1 week",
}
HISTORY_PERIODS = {
    "1h": "1 hour",
    "1d": "1 day",
    "1w": "1 week",
    "1m": "1 month",
}


@app.get("/final_index/average")
@cached
def get_average_index(period: str):
    if period not in PERIODS:
        raise HTTPException(status_code=400, detail="Invalid period. Use: 15min, 1h, 1d, 1w")
    with db_cursor() as cursor:
        cursor.execute("""
            SELECT country, AVG(index)
            FROM final_index
            WHERE timestamp >= NOW() - INTERVAL %s
            GROUP BY country
        """, (PERIODS[period],))
        rows = cursor.fetchall()
    return {row[0]: round(float(row[1]), 2) for row in rows}


# ---------------------------------------------------------------------------
# Stats
# ---------------------------------------------------------------------------

@app.get("/stats/top")
@cached
def get_top_countries(period: str = "1d", limit: int = Query(10, ge=1, le=50)):
    if period not in PERIODS:
        raise HTTPException(status_code=400, detail="Invalid period")
    with db_cursor() as cursor:
        cursor.execute("""
            SELECT country, AVG(index) as avg_index
            FROM final_index
            WHERE timestamp >= NOW() - INTERVAL %s
            GROUP BY country
            ORDER BY avg_index DESC
            LIMIT %s
        """, (PERIODS[period], limit))
        rows = cursor.fetchall()
    return [{"country": r[0], "index": round(float(r[1]), 2)} for r in rows]


@app.get("/stats/history")
@cached
def get_country_history(country: str = Query(..., max_length=64), period: str = "1w"):
    if period not in HISTORY_PERIODS:
        raise HTTPException(status_code=400, detail="Invalid period")
    with db_cursor() as cursor:
        cursor.execute("""
            SELECT timestamp, AVG(index)
            FROM final_index
            WHERE country = %s
              AND timestamp >= NOW() - INTERVAL %s
            GROUP BY timestamp
            ORDER BY timestamp ASC
        """, (country.upper(), HISTORY_PERIODS[period]))
        rows = cursor.fetchall()
    return [{"timestamp": r[0].isoformat(), "index": round(float(r[1]), 2)} for r in rows]


# ---------------------------------------------------------------------------
# GDELT articles
# ---------------------------------------------------------------------------

@app.get("/news/gdelt")
@cached
def get_gdelt_news(theme: str | None = Query(None, max_length=100),
                   limit: int = Query(200, ge=1, le=MAX_LIMIT)):
    query = """
        SELECT id, title, url, source, fetched_at, themes, avg_tone
        FROM articles
        WHERE title IS NOT NULL
          AND title != ''
          AND title NOT LIKE 'article %%'
    """
    params = []
    if theme:
        query += " AND themes ILIKE %s "
        params.append(f"%{theme}%")
    query += " ORDER BY fetched_at DESC LIMIT %s "
    params.append(limit)

    with db_cursor() as cursor:
        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()
    return [
        {
            "id": r[0],
            "title": r[1],
            "url": r[2],
            "source": r[3] or "GDELT",
            "published_at": r[4].isoformat() if r[4] else None,
            "themes": r[5],
            "avg_tone": round(float(r[6]), 2) if r[6] is not None else None
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# News feed
# ---------------------------------------------------------------------------

def _news_rows(rows):
    return [
        {
            "id":           r[0],
            "title":        r[1],
            "url":          r[2],
            "source":       r[3],
            "published_at": r[4].isoformat() if r[4] else None,
        }
        for r in rows
    ]


@app.get("/news/feed")
@cached
def get_news(limit: int = Query(100, ge=1, le=MAX_LIMIT)):
    with db_cursor() as cursor:
        cursor.execute("""
            SELECT id, title, url, source, published_at
            FROM news_feed
            ORDER BY published_at DESC
            LIMIT %s
        """, (limit,))
        rows = cursor.fetchall()
    return _news_rows(rows)


@app.get("/news/{country}")
@cached
def get_news_by_country(country: str = Path(..., max_length=64),
                        limit: int = Query(50, ge=1, le=MAX_LIMIT)):
    ISO3_TO_KEYWORDS = {
        "USA": ["United States", "America", "American", "Washington", "US "],
        "GBR": ["Britain", "British", "UK", "England", "London"],
        "FRA": ["France", "French", "Paris"],
        "DEU": ["Germany", "German", "Berlin"],
        "RUS": ["Russia", "Russian", "Moscow", "Kremlin"],
        "CHN": ["China", "Chinese", "Beijing"],
        "IRN": ["Iran", "Iranian", "Tehran"],
        "ISR": ["Israel", "Israeli", "Jerusalem", "Gaza"],
        "PSE": ["Palestine", "Palestinian", "Gaza", "West Bank"],
        "UKR": ["Ukraine", "Ukrainian", "Kyiv"],
        "PRK": ["North Korea", "Pyongyang", "Kim Jong"],
        "KOR": ["South Korea", "Seoul"],
        "SYR": ["Syria", "Syrian", "Damascus"],
        "IRQ": ["Iraq", "Iraqi", "Baghdad"],
        "AFG": ["Afghanistan", "Afghan", "Kabul", "Taliban"],
        "PAK": ["Pakistan", "Pakistani", "Islamabad"],
        "IND": ["India", "Indian", "New Delhi", "Modi"],
        "TUR": ["Turkey", "Turkish", "Ankara", "Erdogan"],
        "SAU": ["Saudi Arabia", "Saudi", "Riyadh"],
        "YEM": ["Yemen", "Yemeni", "Houthi"],
        "LBN": ["Lebanon", "Lebanese", "Beirut", "Hezbollah"],
        "CAN": ["Canada", "Canadian", "Ottawa", "Trudeau"],
        "AUS": ["Australia", "Australian", "Canberra", "Sydney"],
        "JPN": ["Japan", "Japanese", "Tokyo"],
        "TWN": ["Taiwan", "Taiwanese", "Taipei"],
        "EGY": ["Egypt", "Egyptian", "Cairo"],
        "MAR": ["Morocco", "Moroccan", "Rabat"],
        "NGA": ["Nigeria", "Nigerian", "Abuja"],
        "ZAF": ["South Africa", "Pretoria", "Johannesburg"],
        "VEN": ["Venezuela", "Venezuelan", "Caracas", "Maduro"],
        "COL": ["Colombia", "Colombian", "Bogota"],
        "MEX": ["Mexico", "Mexican", "Mexico City"],
        "ESP": ["Spain", "Spanish", "Madrid"],
        "ITA": ["Italy", "Italian", "Rome"],
        "POL": ["Poland", "Polish", "Warsaw"],
    }
    keywords = ISO3_TO_KEYWORDS.get(country.upper(), [country])
    conditions = " OR ".join(["title ILIKE %s"] * len(keywords))
    params = [f"%{kw}%" for kw in keywords] + [limit]
    with db_cursor() as cursor:
        cursor.execute(f"""
            SELECT id, title, url, source, published_at
            FROM news_feed
            WHERE {conditions}
            ORDER BY published_at DESC
            LIMIT %s
        """, params)
        rows = cursor.fetchall()
    return _news_rows(rows)


# ---------------------------------------------------------------------------
# Proxies
# ---------------------------------------------------------------------------

@app.get("/proxy/military")
def proxy_military():
    from app.aircraft_pipeline import get_snapshot
    return get_snapshot()


@app.get("/proxy/naval")
def proxy_naval():
    from app.naval_pipeline import get_snapshot
    return get_snapshot()
