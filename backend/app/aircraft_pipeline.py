"""
Aircraft pipeline: polls several free readsb-compatible /v2/mil endpoints,
merges them by ICAO hex and keeps the freshest position per aircraft.
"""
import httpx
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

SOURCES = {
    "adsb.lol": "https://api.adsb.lol/v2/mil",
    "adsb.fi":  "https://opendata.adsb.fi/api/v2/mil",
}
MAX_LAST_POSITION_AGE_S = 900

_snapshot: dict = {"ac": [], "sources": {}, "updated_at": None}


def get_snapshot() -> dict:
    return _snapshot


def _fetch(client: httpx.Client, name: str, url: str) -> tuple[str, list[dict] | None]:
    try:
        res = client.get(url)
        res.raise_for_status()
        return name, res.json().get("ac") or []
    except Exception as e:
        print(f"[aircraft] {name} failed: {e}")
        return name, None


def _with_position(a: dict) -> dict | None:
    if a.get("lat") is not None and a.get("lon") is not None:
        return {**a, "stale": False}
    last = a.get("lastPosition") or {}
    if last.get("lat") is None or last.get("seen_pos", 1e9) > MAX_LAST_POSITION_AGE_S:
        return None
    return {**a, "lat": last["lat"], "lon": last["lon"], "seen_pos": last["seen_pos"], "stale": True}


def _merge(results: list[tuple[str, list[dict] | None]]) -> dict[str, dict]:
    merged: dict[str, dict] = {}
    for name, aircraft in results:
        for raw in aircraft or []:
            a = _with_position(raw)
            if not a or not a.get("hex"):
                continue
            current = merged.get(a["hex"])
            if current is None or a.get("seen_pos", 1e9) < current.get("seen_pos", 1e9):
                merged[a["hex"]] = {**a, "source": name}
    return merged


def run_aircraft_pipeline():
    headers = {"User-Agent": "ThirdEye/2.0 (+https://third-eye.online)"}
    with httpx.Client(timeout=10, headers=headers) as client, ThreadPoolExecutor(len(SOURCES)) as pool:
        results = list(pool.map(lambda item: _fetch(client, *item), SOURCES.items()))

    merged = _merge(results)
    if not merged:
        print("[aircraft] Empty result, keeping previous snapshot.")
        return

    _snapshot.update({
        "ac":         list(merged.values()),
        "sources":    {name: (len(ac) if ac is not None else None) for name, ac in results},
        "updated_at": datetime.now(timezone.utc).isoformat(),
    })
    print(f"[aircraft] Snapshot updated: {len(merged)} aircraft from {_snapshot['sources']}.")
