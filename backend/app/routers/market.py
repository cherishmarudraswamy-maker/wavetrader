"""
Market data endpoint — OHLCV data for TradingView charts, sourced from yfinance.
"""
from fastapi import APIRouter, HTTPException, Query
import yfinance as yf

router = APIRouter()

VALID_PERIODS = {"1d", "5d", "1mo", "3mo", "6mo", "1y", "2y", "5y", "ytd", "max"}
VALID_INTERVALS = {"1m", "5m", "15m", "30m", "1h", "1d", "1wk", "1mo"}


@router.get("/chart/{symbol}")
def get_chart_data(
    symbol: str,
    period: str = Query("1y", description="Period: 1d 5d 1mo 3mo 6mo 1y 2y 5y ytd max"),
    interval: str = Query("1d", description="Interval: 1m 5m 15m 30m 1h 1d 1wk 1mo"),
):
    """Return OHLCV data for a symbol in TradingView Lightweight Charts format."""
    if period not in VALID_PERIODS:
        raise HTTPException(status_code=400, detail=f"Invalid period. Use one of: {VALID_PERIODS}")
    if interval not in VALID_INTERVALS:
        raise HTTPException(status_code=400, detail=f"Invalid interval. Use one of: {VALID_INTERVALS}")

    ticker = yf.Ticker(symbol.upper())
    hist = ticker.history(period=period, interval=interval)

    if hist.empty:
        raise HTTPException(status_code=404, detail=f"No data found for {symbol}")

    # TradingView candlestick format: { time, open, high, low, close, volume }
    candles = []
    for ts, row in hist.iterrows():
        # Convert timestamp to Unix seconds (TradingView expects seconds)
        time_val = int(ts.timestamp())
        candles.append({
            "time": time_val,
            "open": round(float(row["Open"]), 4),
            "high": round(float(row["High"]), 4),
            "low": round(float(row["Low"]), 4),
            "close": round(float(row["Close"]), 4),
            "volume": int(row.get("Volume", 0)),
        })

    return {
        "symbol": symbol.upper(),
        "period": period,
        "interval": interval,
        "candles": candles,
    }
