from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
import yfinance as yf

router = APIRouter()


@router.get("/macro")
async def get_macro_indicators():
    """Return key macro economic indicators."""
    tickers = {
        "^TNX": "10Y Treasury Yield",
        "^VIX": "VIX Fear Index",
        "GLD": "Gold",
        "DX-Y.NYB": "US Dollar Index",
    }
    results = []
    for symbol, name in tickers.items():
        try:
            t = yf.Ticker(symbol)
            hist = t.history(period="5d")
            if not hist.empty:
                current = float(hist["Close"].iloc[-1])
                prev = float(hist["Close"].iloc[-2]) if len(hist) > 1 else current
                change = current - prev
                change_pct = ((change / prev) * 100) if prev != 0 else 0
                results.append({
                    "symbol": symbol,
                    "name": name,
                    "value": round(current, 3),
                    "change": round(change, 3),
                    "change_pct": round(change_pct, 2),
                })
        except Exception:
            pass
    return {"indicators": results}


@router.get("/sector-performance")
async def get_sector_etfs():
    """Return sector ETF performance snapshot."""
    sector_etfs = {
        "XLK": "Technology",
        "SOXX": "Semiconductors",
        "CIBR": "Cybersecurity",
        "ROBO": "Robotics",
        "CLOU": "Cloud Computing",
        "BOTZ": "AI & Robotics",
        "XLE": "Energy",
        "IHI": "Medical Devices",
    }
    results = []
    for etf, sector in sector_etfs.items():
        try:
            t = yf.Ticker(etf)
            hist = t.history(period="5d")
            if not hist.empty:
                current = float(hist["Close"].iloc[-1])
                prev = float(hist["Close"].iloc[0])
                change_pct = ((current - prev) / prev) * 100
                results.append({
                    "etf": etf,
                    "sector": sector,
                    "price": round(current, 2),
                    "week_change_pct": round(change_pct, 2),
                })
        except Exception:
            pass
    return {"sectors": results}


class NewsQuery(BaseModel):
    tickers: list[str]
    limit: Optional[int] = 10


@router.post("/news")
async def get_ticker_news(query: NewsQuery):
    """Fetch recent news for given tickers via yfinance."""
    all_news = []
    for ticker in query.tickers[:5]:  # Limit to 5 tickers per request
        try:
            t = yf.Ticker(ticker.upper())
            news = t.news or []
            for item in news[: query.limit]:
                all_news.append({
                    "ticker": ticker.upper(),
                    "title": item.get("title", ""),
                    "publisher": item.get("publisher", ""),
                    "link": item.get("link", ""),
                    "published_at": item.get("providerPublishTime", 0),
                })
        except Exception:
            pass
    return {"news": all_news}
