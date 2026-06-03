from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.api import portfolio, market, ai_copilot, watchlist


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: initialize DB connections, vector store, etc.
    print("InvestIQ API starting up...")
    yield
    # Shutdown
    print("InvestIQ API shutting down...")


app = FastAPI(
    title="InvestIQ — AI Investment Copilot API",
    description="Hedge-fund-grade investment intelligence backend",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://*.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(portfolio.router, prefix="/api/v1/portfolio", tags=["Portfolio"])
app.include_router(market.router, prefix="/api/v1/market", tags=["Market Intelligence"])
app.include_router(ai_copilot.router, prefix="/api/v1/ai", tags=["AI Copilot"])
app.include_router(watchlist.router, prefix="/api/v1/watchlist", tags=["Watchlist"])


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "investiq-api"}
