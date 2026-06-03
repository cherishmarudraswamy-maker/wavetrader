import json
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db, PortfolioSnapshotDB
from app.models.portfolio import (
    RiskMetrics,
    SectorAllocation,
    PerformancePoint,
    DrawdownPoint,
    BucketAnalytics,
    CorrelationMatrix,
)
from app.services.analytics import (
    compute_risk_metrics,
    compute_sector_allocation,
    compute_performance_history,
    compute_drawdown,
    compute_bucket_analytics,
    compute_correlation_matrix,
)
from app import state as portfolio_state

router = APIRouter()

NO_PORTFOLIO = HTTPException(status_code=404, detail="No portfolio uploaded yet — upload a CSV first")


class BucketRequest(BaseModel):
    assignments: List[dict] = []


class FundamentalsRequest(BaseModel):
    symbols: List[str]


@router.get("/risk", response_model=RiskMetrics)
def get_risk_metrics(db: Session = Depends(get_db)):
    portfolio = portfolio_state.get_current()
    if not portfolio:
        raise NO_PORTFOLIO

    all_snaps = (
        db.query(PortfolioSnapshotDB)
        .order_by(PortfolioSnapshotDB.upload_date.asc())
        .all()
    )

    class SnapSimple:
        def __init__(self, s):
            self.total_value = s.total_value
            self.upload_date = s.upload_date.isoformat() if s.upload_date else ""

    return compute_risk_metrics(portfolio, [SnapSimple(s) for s in all_snaps])


@router.get("/sectors", response_model=List[SectorAllocation])
def get_sector_allocation():
    portfolio = portfolio_state.get_current()
    if not portfolio:
        raise NO_PORTFOLIO
    return compute_sector_allocation(portfolio)


@router.get("/performance", response_model=List[PerformancePoint])
def get_performance_history(db: Session = Depends(get_db)):
    all_snaps = (
        db.query(PortfolioSnapshotDB)
        .order_by(PortfolioSnapshotDB.upload_date.asc())
        .all()
    )

    class SnapSimple:
        def __init__(self, s):
            self.total_value = s.total_value
            self.upload_date = s.upload_date.isoformat() if s.upload_date else ""

    return compute_performance_history([SnapSimple(s) for s in all_snaps])


@router.get("/drawdown", response_model=List[DrawdownPoint])
def get_drawdown(db: Session = Depends(get_db)):
    all_snaps = (
        db.query(PortfolioSnapshotDB)
        .order_by(PortfolioSnapshotDB.upload_date.asc())
        .all()
    )

    class SnapSimple:
        def __init__(self, s):
            self.total_value = s.total_value
            self.upload_date = s.upload_date.isoformat() if s.upload_date else ""

    return compute_drawdown([SnapSimple(s) for s in all_snaps])


@router.post("/buckets", response_model=List[BucketAnalytics])
def get_bucket_analytics(request: BucketRequest):
    portfolio = portfolio_state.get_current()
    if not portfolio:
        raise NO_PORTFOLIO
    return compute_bucket_analytics(portfolio, request.assignments)


@router.get("/correlation", response_model=CorrelationMatrix)
def get_correlation_matrix():
    portfolio = portfolio_state.get_current()
    if not portfolio:
        raise NO_PORTFOLIO
    return compute_correlation_matrix(portfolio)


@router.post("/fundamentals")
def get_holding_fundamentals(request: FundamentalsRequest):
    """Fetch fundamentals for a list of symbols from yfinance."""
    import yfinance as yf
    results = []
    for symbol in request.symbols[:20]:
        try:
            info = yf.Ticker(symbol).info
            current = info.get("currentPrice") or info.get("regularMarketPrice") or 0
            high52 = info.get("fiftyTwoWeekHigh") or 0
            results.append({
                "symbol": symbol,
                "name": info.get("shortName") or info.get("longName") or symbol,
                "market_cap": info.get("marketCap") or 0,
                "pe": info.get("trailingPE"),
                "forward_pe": info.get("forwardPE"),
                "peg_ratio": info.get("pegRatio"),
                "revenue_growth": info.get("revenueGrowth"),
                "earnings_growth": info.get("earningsGrowth"),
                "gross_margins": info.get("grossMargins"),
                "operating_margins": info.get("operatingMargins"),
                "fifty_two_week_high": high52,
                "fifty_two_week_low": info.get("fiftyTwoWeekLow") or 0,
                "distance_from_high": ((current - high52) / high52 * 100) if high52 > 0 else 0,
                "analyst_rating": info.get("recommendationKey"),
                "price_target": info.get("targetMeanPrice"),
                "dividend_yield": info.get("dividendYield"),
            })
        except Exception:
            results.append({"symbol": symbol, "name": symbol, "market_cap": 0})
    return results



class BucketRequest(BaseModel):
    assignments: List[dict] = []


class FundamentalsRequest(BaseModel):
    symbols: List[str]


@router.get("/risk/{portfolio_id}", response_model=RiskMetrics)
def get_risk_metrics(portfolio_id: str, db: Session = Depends(get_db)):
    snap = db.query(PortfolioSnapshotDB).filter(PortfolioSnapshotDB.id == portfolio_id).first()
    if not snap:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    portfolio = _db_to_portfolio(snap)

    # Fetch all snapshots for total return calculation
    all_snaps = (
        db.query(PortfolioSnapshotDB)
        .order_by(PortfolioSnapshotDB.upload_date.asc())
        .all()
    )

    class SnapSimple:
        def __init__(self, s):
            self.total_value = s.total_value
            self.upload_date = s.upload_date.isoformat() if s.upload_date else ""

    simple_snaps = [SnapSimple(s) for s in all_snaps]

    return compute_risk_metrics(portfolio, simple_snaps)


@router.get("/sectors/{portfolio_id}", response_model=List[SectorAllocation])
def get_sector_allocation(portfolio_id: str, db: Session = Depends(get_db)):
    snap = db.query(PortfolioSnapshotDB).filter(PortfolioSnapshotDB.id == portfolio_id).first()
    if not snap:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    portfolio = _db_to_portfolio(snap)
    return compute_sector_allocation(portfolio)


@router.get("/performance", response_model=List[PerformancePoint])
def get_performance_history(db: Session = Depends(get_db)):
    all_snaps = (
        db.query(PortfolioSnapshotDB)
        .order_by(PortfolioSnapshotDB.upload_date.asc())
        .all()
    )

    class SnapSimple:
        def __init__(self, s):
            self.total_value = s.total_value
            self.upload_date = s.upload_date.isoformat() if s.upload_date else ""

    return compute_performance_history([SnapSimple(s) for s in all_snaps])


@router.get("/drawdown/{portfolio_id}", response_model=List[DrawdownPoint])
def get_drawdown(portfolio_id: str, db: Session = Depends(get_db)):
    all_snaps = (
        db.query(PortfolioSnapshotDB)
        .order_by(PortfolioSnapshotDB.upload_date.asc())
        .all()
    )

    class SnapSimple:
        def __init__(self, s):
            self.total_value = s.total_value
            self.upload_date = s.upload_date.isoformat() if s.upload_date else ""

    return compute_drawdown([SnapSimple(s) for s in all_snaps])


@router.post("/buckets/{portfolio_id}", response_model=List[BucketAnalytics])
def get_bucket_analytics(
    portfolio_id: str,
    request: BucketRequest,
    db: Session = Depends(get_db),
):
    snap = db.query(PortfolioSnapshotDB).filter(PortfolioSnapshotDB.id == portfolio_id).first()
    if not snap:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    portfolio = _db_to_portfolio(snap)
    return compute_bucket_analytics(portfolio, request.assignments)


@router.get("/correlation/{portfolio_id}", response_model=CorrelationMatrix)
def get_correlation_matrix(portfolio_id: str, db: Session = Depends(get_db)):
    snap = db.query(PortfolioSnapshotDB).filter(PortfolioSnapshotDB.id == portfolio_id).first()
    if not snap:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    portfolio = _db_to_portfolio(snap)
    return compute_correlation_matrix(portfolio)


@router.post("/fundamentals")
def get_holding_fundamentals(request: FundamentalsRequest):
    """Fetch fundamentals for a list of symbols from yfinance."""
    import yfinance as yf
    results = []
    for symbol in request.symbols[:20]:
        try:
            info = yf.Ticker(symbol).info
            current = info.get("currentPrice") or info.get("regularMarketPrice") or 0
            high52 = info.get("fiftyTwoWeekHigh") or 0
            results.append({
                "symbol": symbol,
                "name": info.get("shortName") or info.get("longName") or symbol,
                "market_cap": info.get("marketCap") or 0,
                "pe": info.get("trailingPE"),
                "forward_pe": info.get("forwardPE"),
                "peg_ratio": info.get("pegRatio"),
                "revenue_growth": info.get("revenueGrowth"),
                "earnings_growth": info.get("earningsGrowth"),
                "gross_margins": info.get("grossMargins"),
                "operating_margins": info.get("operatingMargins"),
                "fifty_two_week_high": high52,
                "fifty_two_week_low": info.get("fiftyTwoWeekLow") or 0,
                "distance_from_high": ((current - high52) / high52 * 100) if high52 > 0 else 0,
                "analyst_rating": info.get("recommendationKey"),
                "price_target": info.get("targetMeanPrice"),
                "dividend_yield": info.get("dividendYield"),
            })
        except Exception:
            results.append({"symbol": symbol, "name": symbol, "market_cap": 0})
    return results
