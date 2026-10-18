"""
Naval pipeline: keeps a persistent aisstream.io WebSocket open in a background
thread and classifies vessels from their declared AIS ship type (35 = military
operations, 55 = law enforcement), falling back to well-known hull prefixes.
"""
import asyncio
import json
import os
import re
import threading
import time
from datetime import datetime, timezone

import websockets

STREAM_URL = "wss://stream.aisstream.io/v0/stream"
MESSAGE_TYPES = [
    "PositionReport",
    "StandardClassBPositionReport",
    "ExtendedClassBPositionReport",
    "ShipStaticData",
    "StaticDataReport",
]
POSITION_TTL_S = 6 * 3600
PRUNE_EVERY_S = 300

SHIP_TYPE_CATEGORY = {35: "military", 55: "law_enforcement"}

NAVAL_NAME = re.compile(
    r"^(HMS|HMAS|HMCS|HMNZS|USS|USNS|USCGC|FGS|SPS|ITS|HNLMS|HDMS|HNOMS|HSWMS|KNM|TCG|"
    r"INS|PNS|BNS|ROKS|JS|ROCS|KRI|FNS|ORP|NRP|BRP|ARC|ARA|BAP|CNS|RSS|KD|HTMS|SLNS)\s"
    r"|WARSHIP|\bNAVY\b|\bNAVAL\b|COAST ?GUARD|GARDE[- ]C[OÔ]TES?|KUSTWACHT|KYSTVAKT|GUARDIA COSTIERA"
)

NAV_STATUS = {0: "underway", 1: "anchored", 5: "moored", 8: "underway_sailing"}

_lock = threading.Lock()
_positions: dict[str, dict] = {}
_static: dict[str, dict] = {}
_state = {"connected": False, "last_message_at": None}
_stop = threading.Event()
_thread: threading.Thread | None = None


def _classify(mmsi: str) -> tuple[str, str] | None:
    info = _static.get(mmsi, {})
    category = SHIP_TYPE_CATEGORY.get(info.get("type"))
    if category:
        return category, "ais_type"
    if info.get("name") and NAVAL_NAME.search(info["name"].upper()):
        return "military", "name"
    return None


def get_snapshot() -> dict:
    cutoff = time.time() - POSITION_TTL_S
    vessels = []
    with _lock:
        for mmsi, pos in _positions.items():
            if pos["seen"] < cutoff:
                continue
            match = _classify(mmsi)
            if not match:
                continue
            info = _static.get(mmsi, {})
            vessels.append({
                **{k: v for k, v in pos.items() if k != "seen"},
                "name":        info.get("name") or pos.get("name") or "",
                "callsign":    info.get("callsign"),
                "destination": info.get("destination"),
                "ship_type":   info.get("type"),
                "category":    match[0],
                "match":       match[1],
                "seen_at":     datetime.fromtimestamp(pos["seen"], timezone.utc).isoformat(),
            })
        updated = _state["last_message_at"]

    return {
        "vessels":    vessels,
        "count":      len(vessels),
        "connected":  _state["connected"],
        "updated_at": datetime.fromtimestamp(updated, timezone.utc).isoformat() if updated else None,
    }


def _clean(value) -> str | None:
    if not isinstance(value, str):
        return None
    value = value.replace("@", "").strip()
    return value or None


def _heading(report: dict) -> float:
    heading = report.get("TrueHeading")
    if heading is None or heading == 511:
        heading = report.get("Cog", 0)
    return 0 if heading is None or heading >= 360 else round(heading, 1)


def _handle(msg: dict) -> None:
    msg_type = msg.get("MessageType")
    meta = msg.get("MetaData", {})
    mmsi = str(meta.get("MMSI", ""))
    body = msg.get("Message", {}).get(msg_type, {})
    if not mmsi or not body:
        return

    now = time.time()
    with _lock:
        if msg_type in ("ShipStaticData", "ExtendedClassBPositionReport"):
            info = _static.setdefault(mmsi, {})
            info["name"] = _clean(body.get("Name")) or info.get("name")
            info["type"] = body.get("Type") or info.get("type")
            info["callsign"] = _clean(body.get("CallSign")) or info.get("callsign")
            info["destination"] = _clean(body.get("Destination")) or info.get("destination")
        elif msg_type == "StaticDataReport":
            info = _static.setdefault(mmsi, {})
            report_a, report_b = body.get("ReportA", {}), body.get("ReportB", {})
            if report_a.get("Valid"):
                info["name"] = _clean(report_a.get("Name")) or info.get("name")
            if report_b.get("Valid"):
                info["type"] = report_b.get("ShipType") or info.get("type")
                info["callsign"] = _clean(report_b.get("CallSign")) or info.get("callsign")

        if msg_type.endswith("PositionReport"):
            lat, lon = body.get("Latitude"), body.get("Longitude")
            if lat is None or lon is None or abs(lat) > 90 or abs(lon) > 180:
                return
            speed = body.get("Sog") or 0
            _positions[mmsi] = {
                "mmsi":    mmsi,
                "name":    _clean(meta.get("ShipName")),
                "lat":     lat,
                "lon":     lon,
                "speed":   round(speed, 1) if speed < 102.3 else None,
                "heading": _heading(body),
                "status":  NAV_STATUS.get(body.get("NavigationalStatus")),
                "seen":    now,
            }
        _state["last_message_at"] = now


def _prune() -> None:
    cutoff = time.time() - POSITION_TTL_S
    with _lock:
        for mmsi in [m for m, p in _positions.items() if p["seen"] < cutoff]:
            del _positions[mmsi]


async def _stream(api_key: str) -> None:
    subscribe = json.dumps({
        "APIKey":             api_key,
        "BoundingBoxes":      [[[-90, -180], [90, 180]]],
        "FilterMessageTypes": MESSAGE_TYPES,
    })
    backoff = 5
    last_prune = time.time()

    while not _stop.is_set():
        try:
            async with websockets.connect(STREAM_URL, open_timeout=40, max_size=None) as ws:
                await ws.send(subscribe)
                _state["connected"] = True
                backoff = 5
                print("[naval] Stream connected.")
                while not _stop.is_set():
                    try:
                        raw = await asyncio.wait_for(ws.recv(), timeout=5)
                    except asyncio.TimeoutError:
                        continue
                    _handle(json.loads(raw))
                    if time.time() - last_prune > PRUNE_EVERY_S:
                        _prune()
                        last_prune = time.time()
        except Exception as e:
            print(f"[naval] Stream error: {e}. Reconnecting in {backoff}s.")
        finally:
            _state["connected"] = False

        _stop.wait(backoff)
        backoff = min(backoff * 2, 120)


def start_naval_stream() -> None:
    global _thread
    api_key = os.getenv("AISSTREAM_API_KEY")
    if not api_key:
        print("[naval] AISSTREAM_API_KEY not set, skipping.")
        return
    if _thread and _thread.is_alive():
        return
    _stop.clear()
    _thread = threading.Thread(target=lambda: asyncio.run(_stream(api_key)), name="naval-stream", daemon=True)
    _thread.start()


def stop_naval_stream() -> None:
    _stop.set()
