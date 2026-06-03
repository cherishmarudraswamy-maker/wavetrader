from fastapi import APIRouter, HTTPException

from app.models.portfolio import ChatRequest, ChatResponse, AIInsight, WatchlistStock, TopStocksReport
from app.services.ai_copilot import chat, generate_insights, generate_weekly_watchlist, generate_top_stocks_today
from app import state as portfolio_state
from typing import List

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def copilot_chat(request: ChatRequest):
    """Chat with the AI investment copilot using the current in-memory portfolio."""
    portfolio = portfolio_state.get_current()
    history = [{"role": m.role, "content": m.content} for m in request.history]
    response_text = await chat(request.message, portfolio, history)
    return ChatResponse(response=response_text)


@router.post("/insights", response_model=List[AIInsight])
async def get_portfolio_insights():
    """Generate AI-powered insights for the current portfolio."""
    portfolio = portfolio_state.get_current()
    if not portfolio:
        raise HTTPException(status_code=404, detail="No portfolio uploaded yet")
    return await generate_insights(portfolio)


@router.get("/watchlist", response_model=List[WatchlistStock])
async def get_weekly_watchlist():
    """Generate top stocks to watch this week based on the investment strategy."""
    portfolio = portfolio_state.get_current()
    return await generate_weekly_watchlist(portfolio)


@router.get("/top-stocks", response_model=TopStocksReport)
async def get_top_stocks_today():
    """Generate today's top stock picks with full decision framework and weekly action plan."""
    portfolio = portfolio_state.get_current()
    return await generate_top_stocks_today(portfolio)
