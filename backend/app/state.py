"""
Global in-memory store for the current portfolio.
Replaces DB lookups for analytics and copilot — always uses the latest upload.
"""
from typing import Optional
from app.models.portfolio import Portfolio

_current: Optional[Portfolio] = None


def get_current() -> Optional[Portfolio]:
    return _current


def set_current(portfolio: Portfolio) -> None:
    global _current
    _current = portfolio


def clear() -> None:
    global _current
    _current = None
