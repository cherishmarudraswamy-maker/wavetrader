from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os

from dotenv import load_dotenv
load_dotenv()  # Load backend/.env before anything else

from app.database import create_tables
from app.routers import portfolio, analytics, copilot, hedge_funds, market


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    yield


app = FastAPI(
    title="WaveTrader API",
    description="AI Investment Copilot — analytics engine and portfolio intelligence",
    version="1.0.0",
    lifespan=lifespan,
)

origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(portfolio.router, prefix="/portfolio", tags=["Portfolio"])
app.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
app.include_router(copilot.router, prefix="/copilot", tags=["Copilot"])
app.include_router(hedge_funds.router, prefix="/hedge-funds", tags=["Hedge Funds"])
app.include_router(market.router, prefix="/market", tags=["Market Data"])


@app.get("/health")
def health():
    return {"status": "ok", "service": "WaveTrader API"}
