"""
Grade code answers while the participant is still typing.

Pure helpers over a session's `precheck` blob (0013). The route decides when
to run code and writes the result; this module says what is worth running and
whether a cached run still applies.

  fingerprint(code)         the cache key
  stale(entry, code, now)   True when this answer needs a fresh run
  cached_run(entry, code)   (stdout, error, approach) if the cache matches

THROTTLE. A participant who autosaves a different program every two seconds
would otherwise run the shared pool on their own. One run per question per
MIN_GAP_SECONDS is enough: the last autosave before Submit is the one that
matters, and Submit runs anything the cache missed.
"""

import hashlib
from datetime import datetime, timezone
from typing import Any, Optional, Tuple

MIN_GAP_SECONDS = 20


def fingerprint(code: str) -> str:
    return hashlib.sha256(code.encode("utf-8")).hexdigest()[:24]


def code_of(answer: Any) -> Optional[str]:
    code = answer.get("code") if isinstance(answer, dict) else answer
    return code if isinstance(code, str) and code.strip() else None


def stale(entry: Optional[dict], code: str, now: Optional[datetime] = None) -> bool:
    """Does this code need a run? New code, and not within the throttle gap."""
    if entry is None:
        return True
    if entry.get("hash") == fingerprint(code):
        return False
    now = now or datetime.now(timezone.utc)
    try:
        last = datetime.fromisoformat(entry["at"])
    except (KeyError, TypeError, ValueError):
        return True
    return (now - last).total_seconds() >= MIN_GAP_SECONDS


def cached_run(entry: Optional[dict], code: str) -> Optional[Tuple[Optional[str], Optional[str], dict]]:
    """(stdout, error, extra) from the cache when it matches this code, else None."""
    if not entry or entry.get("hash") != fingerprint(code):
        return None
    extra = {k: entry[k] for k in ("approach", "approach_p") if k in entry}
    return entry.get("stdout"), entry.get("error"), extra
