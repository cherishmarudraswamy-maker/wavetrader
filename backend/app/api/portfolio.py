from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import yfinance as yf

router = APIRouter()


class HoldingIn(BaseModel):
    ticker: str
    shares: float
    entry_price: float
    horizon: str
    conviction: str
    thesis: str
    sector: str


@router.get("/summary")
async def get_portfolio_summary():
    """Return portfolio summary with live prices."""
    return {
        "message": "Connect your portfolio via /portfolio/holdings to get live data.",
        "endpoints": {
            "holdings": "GET /portfolio/holdings",
            "performance": "GET /portfolio/performance",
            "risk": "GET /portfolio/risk-analysis",
            "simulate": "POST /portfolio/simulate",
        },
    }


@router.get("/quote/{ticker}")
async def get_quote(ticker: str):
    """Fetch live quote for a ticker using yfinance."""
    try:
        stock = yf.Ticker(ticker.upper())
        info = stock.fast_info
        hist = stock.history(period="1d", interval="1m")
        if hist.empty:
            raise HTTPException(status_code=404, detail=f"No data for {ticker}")

        current = float(hist["Close"].iloc[-1])
        open_price = float(hist["Open"].iloc[0])
        change = current - open_price
        change_pct = (change / open_price) * 100

        return {
            "ticker": ticker.upper(),
            "price": round(current, 2),
            "change": round(change, 2),
            "change_pct": round(change_pct, 2),
            "volume": int(hist["Volume"].sum()),
            "market_cap": getattr(info, "market_cap", None),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/history/{ticker}")
async def get_price_history(ticker: str, period: str = "1y"):
    """Return OHLCV history for charting."""
    valid_periods = {"1mo", "3mo", "6mo", "1y", "2y", "5y"}
    if period not in valid_periods:
        raise HTTPException(status_code=400, detail=f"Invalid period. Use one of: {valid_periods}")

    try:
        stock = yf.Ticker(ticker.upper())
        hist = stock.history(period=period)
        if hist.empty:
            raise HTTPException(status_code=404, detail=f"No history for {ticker}")

        return {
            "ticker": ticker.upper(),
            "period": period,
            "data": [
                {
                    "date": str(idx.date()),
                    "open": round(float(row["Open"]), 2),
                    "high": round(float(row["High"]), 2),
                    "low": round(float(row["Low"]), 2),
                    "close": round(float(row["Close"]), 2),
                    "volume": int(row["Volume"]),
                }
                for idx, row in hist.iterrows()
            ],
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
