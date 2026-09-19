"""
Hardware Weather — today's calibration for real quantum devices.

Every lab can run its circuit against a named IBM machine's *current* error
rates instead of an ideal simulator. The numbers come from IBM's backend
properties (T1, T2, readout error, per-gate error) and are served here in one
normalised shape so the frontend never sees IBM's raw format.

Source, in order:
  1. IBM Quantum Platform REST, when IBM_QUANTUM_TOKEN and IBM_SERVICE_CRN are
     set. Cached in-process for CACHE_SECONDS: calibration is refreshed by IBM
     roughly daily, so hammering it per request would only cost quota.
  2. content/devices/snapshot.json otherwise — a saved calibration so local dev
     and demos work with no account. The response says which one you got, and
     the UI shows the date, so a snapshot can never pass for live data.
"""
import json
import logging
import os
import time

import httpx
from fastapi import APIRouter, HTTPException

logger = logging.getLogger(__name__)
router = APIRouter()

CACHE_SECONDS = 6 * 3600
SNAPSHOT_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "content", "devices", "snapshot.json")
IBM_API = os.getenv("IBM_QUANTUM_API", "https://quantum.cloud.ibm.com/api")
# Devices with more qubits than this are trimmed in the coupling map only; the
# whole property list still ships. 133 qubits × ~6 numbers is ~5 kB gzipped.
_cache = {"at": 0.0, "payload": None}


def _headers():
    return {
        "Authorization": f"Bearer {os.getenv('IBM_QUANTUM_TOKEN')}",
        "Service-CRN": os.getenv("IBM_SERVICE_CRN", ""),
        "IBM-API-Version": "2024-01-01",
        "Accept": "application/json",
    }


def _param(entries, name):
    for entry in entries or []:
        if entry.get("name") == name:
            return entry.get("value")
    return None


def _normalise(name, meta, props):
    """IBM BackendProperties -> the flat shape the frontend reads."""
    qubits = []
    for q in props.get("qubits", []):
        qubits.append({
            "t1_us": _param(q, "T1"),
            "t2_us": _param(q, "T2"),
            "readout_error": _param(q, "readout_error"),
            "frequency_ghz": _param(q, "frequency"),
        })
    couplers = []
    for g in props.get("gates", []):
        if len(g.get("qubits", [])) == 2:
            couplers.append({"pair": g["qubits"], "gate": g.get("gate"), "error": _param(g.get("parameters"), "gate_error")})
        elif g.get("gate") in ("sx", "x") and len(g.get("qubits", [])) == 1:
            idx = g["qubits"][0]
            if idx < len(qubits) and qubits[idx].get("sx_error") is None:
                qubits[idx]["sx_error"] = _param(g.get("parameters"), "gate_error")
    return {
        "name": name,
        "qubits": len(qubits),
        "processor": meta.get("processor_type", {}),
        "status": (meta.get("status") or {}).get("name"),
        "calibration_at": props.get("last_update_date"),
        "qubit_props": qubits,
        "couplers": couplers,
    }


def _fetch_ibm():
    with httpx.Client(timeout=20.0, headers=_headers()) as client:
        listing = client.get(f"{IBM_API}/v1/backends").raise_for_status().json()
        devices = []
        for meta in listing.get("devices", []):
            if (meta.get("status") or {}).get("name") != "online" or meta.get("qubits", 0) < 5:
                continue
            props = client.get(f"{IBM_API}/v1/backends/{meta['name']}/properties").raise_for_status().json()
            devices.append(_normalise(meta["name"], meta, props))
    return {"source": "ibm", "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "devices": devices}


def _snapshot():
    with open(SNAPSHOT_PATH, encoding="utf-8") as fh:
        payload = json.load(fh)
    payload["source"] = "snapshot"
    return payload


@router.get("/devices")
def list_devices():
    now = time.time()
    if _cache["payload"] and now - _cache["at"] < CACHE_SECONDS:
        return _cache["payload"]
    payload = None
    if os.getenv("IBM_QUANTUM_TOKEN") and os.getenv("IBM_SERVICE_CRN"):
        try:
            payload = _fetch_ibm()
        except Exception as exc:  # network, auth, shape — all mean "fall back", not "500"
            logger.warning("IBM calibration fetch failed, serving snapshot: %s", exc)
    if payload is None:
        try:
            payload = _snapshot()
        except OSError as exc:
            raise HTTPException(status_code=503, detail="No device calibration available") from exc
    _cache.update(at=now, payload=payload)
    return payload
