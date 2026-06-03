from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

router = APIRouter()


class WatchlistItemIn(BaseModel):
    ticker: str
    name: str
    sector: str
    target_horizon: str
    conviction: str
    notes: Optional[str] = None
    target_price: Optional[float] = None
    catalysts: list[str] = []


@router.get("/")
async def get_watchlist():
    """Return user's watchlist. In production: fetches from PostgreSQL."""
    return {"watchlist": [], "message": "Connect database to persist watchlist."}


@router.post("/")
async def add_to_watchlist(item: WatchlistItemIn):
    """Add company to watchlist."""
    return {"added": item.ticker, "message": "In production: persisted to database."}


@router.delete("/{ticker}")
async def remove_from_watchlist(ticker: str):
    """Remove company from watchlist."""
    return {"removed": ticker.upper()}
