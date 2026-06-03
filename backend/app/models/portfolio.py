from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


class InvestmentBucket(str, Enum):
    short_term = "short-term"
    three_year = "3-year"
    six_year = "6-year"
    ten_year = "10-year"
    unassigned = "unassigned"


class BucketAssignment(BaseModel):
    symbol: str
    bucket: InvestmentBucket = InvestmentBucket.unassigned
    conviction: str = "medium"
    thesis: str = ""
    target_price: Optional[float] = None
    stop_loss: Optional[float] = None


class Holding(BaseModel):
    id: str
    symbol: str
    name: str
    sector: str = "Other"
    industry: str = ""
    qty: float
    entry_price: float
    current_price: float
    market_value: float
    cost_basis: float
    unrealized_pnl: float
    unrealized_pnl_pct: float
    portfolio_weight: float = 0.0
    bucket: InvestmentBucket = InvestmentBucket.unassigned
    side: str = "long"
    asset_class: str = "stock"
    change_today: Optional[float] = None
    change_today_pct: Optional[float] = None


class Portfolio(BaseModel):
    id: str
    upload_date: str
    filename: str
    total_value: float
    total_cost_basis: float
    total_unrealized_pnl: float
    total_unrealized_pnl_pct: float
    cash_balance: float
    buying_power: float
    holdings: List[Holding]


class PortfolioSnapshot(BaseModel):
    id: str
    upload_date: str
    filename: str
    total_value: float
    total_pnl: float
    total_pnl_pct: float
    holdings_count: int


class RiskMetrics(BaseModel):
    sharpe_ratio: Optional[float] = None
    sortino_ratio: Optional[float] = None
    beta: Optional[float] = None
    alpha: Optional[float] = None
    max_drawdown: Optional[float] = None
    annualized_volatility: Optional[float] = None
    var_95: Optional[float] = None
    calmar_ratio: Optional[float] = None
    treynor_ratio: Optional[float] = None
    information_ratio: Optional[float] = None
    total_return: Optional[float] = None
    annualized_return: Optional[float] = None
    win_rate: Optional[float] = None


class SectorAllocation(BaseModel):
    sector: str
    weight: float
    sp500_weight: float
    deviation: float
    market_value: float
    holding_count: int
    holdings: List[str]
    color: str


class PerformancePoint(BaseModel):
    date: str
    portfolio_value: float
    portfolio_return: float
    spy_return: float
    qqq_return: float
    portfolio_normalized: float
    spy_normalized: float
    qqq_normalized: float


class DrawdownPoint(BaseModel):
    date: str
    drawdown: float
    portfolio_value: float


class BucketAnalytics(BaseModel):
    bucket: str
    label: str
    total_value: float
    weight: float
    unrealized_pnl: float
    unrealized_pnl_pct: float
    holdings_count: int
    top_holdings: List[dict]
    risk_level: str
    color: str


class AIInsight(BaseModel):
    id: str
    type: str
    title: str
    body: str
    confidence: float
    symbols: List[str]
    action: Optional[str] = None
    generated_at: str


class WatchlistStock(BaseModel):
    symbol: str
    name: str
    action: str  # "BUY" | "WATCH" | "ADD_TO_POSITION"
    bucket: str  # "long-term" | "medium-term" | "tactical"
    thesis: str
    bull_case: str
    bear_case: str
    key_catalysts: List[str]
    key_risks: List[str]
    confidence: float
    suggested_position_pct: float
    risk_reward: str
    already_owned: bool = False


class TopStockPick(BaseModel):
    symbol: str
    name: str
    action: str          # BUY | ADD_TO_POSITION | WATCH | TRIM
    bucket: str          # long-term | medium-term | tactical
    thesis: str
    bull_case: str
    bear_case: str
    key_catalysts: List[str]
    key_risks: List[str]
    confidence: float
    suggested_amount_usd: float   # dollar amount from $5K weekly capital
    risk_reward: str
    already_owned: bool = False
    # Tactical-only fields
    entry_zone: Optional[str] = None
    stop_loss: Optional[str] = None
    profit_target: Optional[str] = None
    time_horizon: Optional[str] = None


class TopStocksReport(BaseModel):
    picks: List[TopStockPick]
    weekly_summary: str
    new_capital_plan: str     # how to deploy the $5K
    sectors_to_add: List[str]
    sectors_to_trim: List[str]
    positions_to_trim: List[str]
    generated_at: str


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    portfolio_id: Optional[str] = None
    history: List[ChatMessage] = []


class ChatResponse(BaseModel):
    response: str


class WeeklyChange(BaseModel):
    symbol: str
    change_type: str
    previous_qty: float
    current_qty: float
    previous_value: float
    current_value: float
    pnl_change: float


class HoldingFundamentals(BaseModel):
    symbol: str
    name: str
    market_cap: float
    pe: Optional[float] = None
    forward_pe: Optional[float] = None
    peg_ratio: Optional[float] = None
    revenue_growth: Optional[float] = None
    earnings_growth: Optional[float] = None
    gross_margins: Optional[float] = None
    operating_margins: Optional[float] = None
    fifty_two_week_high: float = 0.0
    fifty_two_week_low: float = 0.0
    distance_from_high: float = 0.0
    analyst_rating: Optional[str] = None
    price_target: Optional[float] = None
    dividend_yield: Optional[float] = None


class CorrelationMatrix(BaseModel):
    symbols: List[str]
    matrix: List[List[float]]
