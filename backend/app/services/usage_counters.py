"""Daily counts shared by every API process (migration 0022_usage_counters.sql).

For ceilings that bound spend, such as the tutor's daily caps. An in-process
dict made those per replica and reset them every time the container scaled
to zero; the database row survives both. The per-minute buckets in
rate_limit.py stay in the process on purpose: they protect that process.

If the database cannot be reached the count falls back to this process's
own dict, so a ceiling still holds per process rather than vanishing, and
the tutor keeps working through a database hiccup. The fallback is logged.
"""

import logging
from datetime import datetime, timezone
from typing import Dict

import httpx
from postgrest.exceptions import APIError

from app.db import service_db

logger = logging.getLogger(__name__)

_local: Dict[str, int] = {}


def _today() -> str:
    return datetime.now(timezone.utc).date().isoformat()


def _count_locally(day: str, bucket: str) -> int:
    key = f"{day}:{bucket}"
    _local[key] = _local.get(key, 0) + 1
    for stale in [k for k in _local if not k.startswith(day)]:
        _local.pop(stale, None)
    return _local[key]


def bump_today(bucket: str) -> int:
    """Add one to today's count for `bucket` and return the new count.

    Blocking (one PostgREST call); call it from a threadpool in async code.
    """
    day = _today()
    try:
        result = service_db().rpc("bump_usage_counter", {"p_bucket": bucket, "p_day": day}).execute()
    except (APIError, httpx.HTTPError) as exc:
        logger.warning("usage_counters: falling back to the process count for %s (%s)", bucket, exc)
        return _count_locally(day, bucket)
    return int(result.data)
