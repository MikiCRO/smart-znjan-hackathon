"""Timestamp helpers.

The whole app stores *naive UTC* datetimes (SQLite has no tz-aware type), so
every write goes through `utcnow()` and every inbound client timestamp through
`to_naive_utc()`. Mixing naive local time in — which `datetime.utcnow()` invites
now that it is deprecated — silently shifts every comparison by the tz offset.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone


def utcnow() -> datetime:
    """Current UTC time as a naive datetime."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def to_naive_utc(dt: datetime) -> datetime:
    """Normalise a possibly tz-aware client timestamp to naive UTC."""
    if dt.tzinfo is None:
        return dt
    return dt.astimezone(timezone.utc).replace(tzinfo=None)


def day_start(dt: datetime | None = None) -> datetime:
    """Midnight of the given (UTC) day."""
    d = dt or utcnow()
    return datetime(d.year, d.month, d.day)


def days_ago(days: int) -> datetime:
    return utcnow() - timedelta(days=days)
