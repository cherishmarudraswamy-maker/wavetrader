import json
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db, PortfolioSnapshotDB
from app.models.portfolio import Portfolio, PortfolioSnapshot, WeeklyChange
from app.services.parser import parse_portfolio_file
from app import state as portfolio_state

router = APIRouter()


def _db_to_portfolio(db_snap: PortfolioSnapshotDB) -> Portfolio:
    holdings = json.loads(db_snap.holdings_json)
    from app.models.portfolio import Holding, InvestmentBucket
    holding_objects = [Holding(**h) for h in holdings]
    return Portfolio(
        id=db_snap.id,
        upload_date=db_snap.upload_date.isoformat() if db_snap.upload_date else "",
        filename=db_snap.filename,
        total_value=db_snap.total_value,
        total_cost_basis=db_snap.total_cost_basis,
        total_unrealized_pnl=db_snap.total_unrealized_pnl,
        total_unrealized_pnl_pct=db_snap.total_unrealized_pnl_pct,
        cash_balance=db_snap.cash_balance,
        buying_power=db_snap.buying_power,
        holdings=holding_objects,
    )


@router.post("/upload", response_model=Portfolio)
async def upload_portfolio(
    file: UploadFile = File(...),
    bucket_assignments: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    """Upload an Alpaca positions CSV/XLSX and parse it into a portfolio snapshot."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    allowed_extensions = (".csv", ".xlsx", ".xls")
    if not any(file.filename.lower().endswith(ext) for ext in allowed_extensions):
        raise HTTPException(
            status_code=400,
            detail=f"File must be CSV or Excel. Received: {file.filename}",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    # Parse bucket assignments JSON if provided
    bucket_list = None
    if bucket_assignments:
        try:
            bucket_list = json.loads(bucket_assignments)
        except json.JSONDecodeError:
            bucket_list = None

    try:
        portfolio = parse_portfolio_file(content, file.filename, bucket_list)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse portfolio: {str(e)}")

    # Store as current in-memory portfolio (used by analytics + copilot)
    portfolio_state.set_current(portfolio)

    # Also persist to DB for historical snapshots
    holdings_dicts = [h.model_dump() for h in portfolio.holdings]
    # Convert enums to strings for JSON serialization
    for h in holdings_dicts:
        if hasattr(h.get("bucket"), "value"):
            h["bucket"] = h["bucket"].value

    db_snap = PortfolioSnapshotDB(
        id=portfolio.id,
        upload_date=datetime.fromisoformat(portfolio.upload_date.replace("Z", "+00:00")),
        filename=portfolio.filename,
        total_value=portfolio.total_value,
        total_cost_basis=portfolio.total_cost_basis,
        total_unrealized_pnl=portfolio.total_unrealized_pnl,
        total_unrealized_pnl_pct=portfolio.total_unrealized_pnl_pct,
        cash_balance=portfolio.cash_balance,
        buying_power=portfolio.buying_power,
        holdings_json=json.dumps(holdings_dicts, default=str),
    )
    db.add(db_snap)
    db.commit()

    return portfolio


@router.get("/latest", response_model=Portfolio)
def get_latest_portfolio(db: Session = Depends(get_db)):
    """Get the most recently uploaded portfolio."""
    snap = (
        db.query(PortfolioSnapshotDB)
        .order_by(PortfolioSnapshotDB.upload_date.desc())
        .first()
    )
    if not snap:
        raise HTTPException(status_code=404, detail="No portfolios uploaded yet")
    return _db_to_portfolio(snap)


@router.get("/snapshots", response_model=List[PortfolioSnapshot])
def list_snapshots(db: Session = Depends(get_db)):
    """List all portfolio snapshots ordered by date."""
    snaps = (
        db.query(PortfolioSnapshotDB)
        .order_by(PortfolioSnapshotDB.upload_date.desc())
        .all()
    )
    return [
        PortfolioSnapshot(
            id=s.id,
            upload_date=s.upload_date.isoformat() if s.upload_date else "",
            filename=s.filename,
            total_value=s.total_value,
            total_pnl=s.total_unrealized_pnl,
            total_pnl_pct=s.total_unrealized_pnl_pct,
            holdings_count=len(json.loads(s.holdings_json)),
        )
        for s in snaps
    ]


@router.get("/{portfolio_id}", response_model=Portfolio)
def get_portfolio(portfolio_id: str, db: Session = Depends(get_db)):
    snap = db.query(PortfolioSnapshotDB).filter(PortfolioSnapshotDB.id == portfolio_id).first()
    if not snap:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    return _db_to_portfolio(snap)


@router.delete("/{portfolio_id}")
def delete_portfolio(portfolio_id: str, db: Session = Depends(get_db)):
    snap = db.query(PortfolioSnapshotDB).filter(PortfolioSnapshotDB.id == portfolio_id).first()
    if not snap:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    db.delete(snap)
    db.commit()
    return {"deleted": portfolio_id}


@router.get("/changes", response_model=List[WeeklyChange])
def get_weekly_changes(
    current_id: str,
    previous_id: str,
    db: Session = Depends(get_db),
):
    current_snap = db.query(PortfolioSnapshotDB).filter(PortfolioSnapshotDB.id == current_id).first()
    prev_snap = db.query(PortfolioSnapshotDB).filter(PortfolioSnapshotDB.id == previous_id).first()

    if not current_snap or not prev_snap:
        raise HTTPException(status_code=404, detail="One or both portfolio IDs not found")

    current_portfolio = _db_to_portfolio(current_snap)

    from app.services.analytics import compute_weekly_changes
    return compute_weekly_changes(current_portfolio, prev_snap.holdings_json)
