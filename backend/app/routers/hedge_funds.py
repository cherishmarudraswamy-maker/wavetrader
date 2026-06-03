"""
Hedge fund 13F holdings endpoints.
"""
from fastapi import APIRouter, HTTPException, Query
from app.services.hedge_funds import (
    get_all_managers,
    get_holdings,
    compare_with_portfolio,
)

router = APIRouter()


@router.get("/managers")
async def list_managers():
    """Return list of tracked hedge fund managers."""
    return await get_all_managers()


@router.get("/{manager_id}/holdings")
async def manager_holdings(manager_id: str):
    """Return the latest 13F holdings for a given manager."""
    holdings = await get_holdings(manager_id)
    if not holdings:
        raise HTTPException(status_code=404, detail="Holdings not found or filing unavailable")
    return {"manager_id": manager_id, "holdings": holdings}


@router.get("/{manager_id}/compare")
async def compare_holdings(
    manager_id: str,
    symbols: str = Query(..., description="Comma-separated list of portfolio ticker symbols"),
):
    """Compare hedge fund positions against user portfolio symbols."""
    user_symbols = [s.strip().upper() for s in symbols.split(",") if s.strip()]
    result = await compare_with_portfolio(manager_id, user_symbols)
    return {"manager_id": manager_id, **result}
