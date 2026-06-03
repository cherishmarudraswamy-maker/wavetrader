"""
Alpaca CSV/Excel portfolio parser.
Handles Alpaca's positions export format and enriches with yfinance data.
"""
import io
import json
import uuid
from datetime import datetime, timezone
from typing import Optional

import pandas as pd
import yfinance as yf

from app.models.portfolio import Holding, Portfolio, InvestmentBucket

# Column name aliases for various Alpaca export formats
SYMBOL_ALIASES = ["Symbol", "symbol", "Ticker", "ticker", "Stock"]
QTY_ALIASES = ["Qty", "qty", "Quantity", "quantity", "Shares", "shares"]
MARKET_VALUE_ALIASES = ["Market Value", "market_value", "Market_Value", "Mkt Value", "Current Value (USD)", "Current Value"]
COST_BASIS_ALIASES = ["Cost Basis", "cost_basis", "Cost_Basis", "Avg Cost Basis", "Invested (USD)", "Invested"]
CURRENT_PRICE_ALIASES = ["Current Price", "current_price", "Last Price", "Price", "Close", "Current Price (USD)"]
AVG_ENTRY_ALIASES = ["Avg Entry Price", "avg_entry_price", "Average Entry", "Entry Price", "Avg Cost", "Avg Price (USD)", "Avg Price", "Average Price"]
PNL_ALIASES = ["Unrealized P/L", "Unrealized P&L", "unrealized_pl", "Unrealized Gain/Loss", "P&L (USD)", "P&L", "Gain/Loss"]
PNL_PCT_ALIASES = ["Unrealized P/L %", "Unrealized P&L %", "unrealized_plpc", "Unrealized P/L%", "P&L (%)", "P&L%", "Gain/Loss %"]
CHANGE_ALIASES = ["Change Today", "change_today", "Daily Change", "Chg"]
CHANGE_PCT_ALIASES = ["Change Today %", "change_today_pct", "Daily Change %", "Chg %"]
SIDE_ALIASES = ["Side", "side", "Position Type"]

SECTOR_COLORS = {
    "Technology": "#00b4d8",
    "Semiconductors": "#7c4dff",
    "Consumer Discretionary": "#ff6b35",
    "Healthcare": "#00e676",
    "Financials": "#2979ff",
    "Energy": "#ffab00",
    "Industrials": "#f06292",
    "Communication Services": "#4dd0e1",
    "Consumer Staples": "#aed581",
    "Materials": "#ff8a65",
    "Real Estate": "#ce93d8",
    "Utilities": "#80cbc4",
    "ETF": "#b0bec5",
    "Other": "#78909c",
}


def find_col(df: pd.DataFrame, aliases: list[str]) -> Optional[str]:
    """Find first matching column name from a list of aliases."""
    for alias in aliases:
        if alias in df.columns:
            return alias
    return None


def safe_float(val, default: float = 0.0) -> float:
    """Convert value to float, stripping currency symbols, +/- signs handled."""
    if val is None or (isinstance(val, float) and pd.isna(val)):
        return default
    try:
        if isinstance(val, str):
            val = val.replace("$", "").replace(",", "").replace("%", "").strip()
            # pandas may read +12.76 as string; strip leading + explicitly
            if val.startswith("+"):
                val = val[1:]
        return float(val)
    except (ValueError, TypeError):
        return default


def enrich_holding(symbol: str, ticker_info: dict) -> dict:
    """Extract sector, industry, name, and fundamentals from yfinance ticker info."""
    name = ticker_info.get("shortName") or ticker_info.get("longName") or symbol
    sector = ticker_info.get("sector") or (
        "ETF" if ticker_info.get("quoteType") == "ETF" else "Other"
    )
    industry = ticker_info.get("industry") or ""

    # Normalize semiconductor into its own bucket
    if "semiconductor" in industry.lower():
        sector = "Semiconductors"

    return {
        "name": name,
        "sector": sector,
        "industry": industry,
        "asset_class": (
            "etf"
            if ticker_info.get("quoteType") == "ETF"
            else "stock"
        ),
    }


def parse_portfolio_file(
    content: bytes,
    filename: str,
    bucket_assignments: list[dict] | None = None,
) -> Portfolio:
    """
    Parse an Alpaca positions CSV/XLSX and return a Portfolio object.
    Enriches with yfinance sector/name data.
    """
    # ── Load file ───────────────────────────────────────────────
    if filename.endswith(".xlsx") or filename.endswith(".xls"):
        df = pd.read_excel(io.BytesIO(content))
    else:
        # Try multiple encodings
        for enc in ("utf-8", "utf-8-sig", "latin-1"):
            try:
                df = pd.read_csv(io.BytesIO(content), encoding=enc)
                break
            except Exception:
                continue
        else:
            raise ValueError("Could not parse CSV file. Ensure it is UTF-8 encoded.")

    # Strip whitespace from column names
    df.columns = [str(c).strip() for c in df.columns]

    # ── Identify required columns ────────────────────────────────
    symbol_col = find_col(df, SYMBOL_ALIASES)
    if not symbol_col:
        raise ValueError(
            "Could not find Symbol column. Expected one of: " + ", ".join(SYMBOL_ALIASES)
        )

    qty_col = find_col(df, QTY_ALIASES)
    market_value_col = find_col(df, MARKET_VALUE_ALIASES)
    cost_basis_col = find_col(df, COST_BASIS_ALIASES)
    current_price_col = find_col(df, CURRENT_PRICE_ALIASES)
    entry_price_col = find_col(df, AVG_ENTRY_ALIASES)
    pnl_col = find_col(df, PNL_ALIASES)
    pnl_pct_col = find_col(df, PNL_PCT_ALIASES)
    change_col = find_col(df, CHANGE_ALIASES)
    change_pct_col = find_col(df, CHANGE_PCT_ALIASES)
    side_col = find_col(df, SIDE_ALIASES)

    # Filter out rows without symbol
    df = df.dropna(subset=[symbol_col])
    df = df[df[symbol_col].astype(str).str.strip() != ""]

    # ── Bucket assignment lookup ─────────────────────────────────
    bucket_map: dict[str, dict] = {}
    if bucket_assignments:
        for ba in bucket_assignments:
            bucket_map[ba.get("symbol", "").upper()] = ba

    # ── Enrich with yfinance ─────────────────────────────────────
    symbols = df[symbol_col].astype(str).str.strip().str.upper().tolist()
    yf_info: dict[str, dict] = {}

    # Batch download tickers (faster than individual)
    try:
        tickers = yf.Tickers(" ".join(symbols))
        for sym in symbols:
            try:
                yf_info[sym] = tickers.tickers[sym].fast_info.__dict__ if hasattr(tickers.tickers[sym], "fast_info") else {}
                # Also get the full info for sector etc
                info = tickers.tickers[sym].info
                yf_info[sym] = info
            except Exception:
                yf_info[sym] = {}
    except Exception:
        for sym in symbols:
            try:
                yf_info[sym] = yf.Ticker(sym).info
            except Exception:
                yf_info[sym] = {}

    # ── Build holdings ───────────────────────────────────────────
    holdings = []
    total_market_value = 0.0

    for _, row in df.iterrows():
        symbol = str(row[symbol_col]).strip().upper()

        qty = safe_float(row.get(qty_col) if qty_col else None)
        if qty == 0:
            continue  # Skip empty rows

        current_price = safe_float(row.get(current_price_col) if current_price_col else None)
        entry_price = safe_float(row.get(entry_price_col) if entry_price_col else None)
        market_value = safe_float(row.get(market_value_col) if market_value_col else None)
        cost_basis = safe_float(row.get(cost_basis_col) if cost_basis_col else None)
        unrealized_pnl = safe_float(row.get(pnl_col) if pnl_col else None)
        unrealized_pnl_pct = safe_float(row.get(pnl_pct_col) if pnl_pct_col else None)
        change_today = safe_float(row.get(change_col) if change_col else None)
        change_today_pct = safe_float(row.get(change_pct_col) if change_pct_col else None)
        side = str(row.get(side_col, "long")).lower() if side_col else "long"

        # Derive missing values
        if market_value == 0 and qty > 0 and current_price > 0:
            market_value = qty * current_price
        if cost_basis == 0 and qty > 0 and entry_price > 0:
            cost_basis = qty * entry_price
        if current_price == 0 and market_value > 0 and qty > 0:
            current_price = market_value / qty
        if entry_price == 0 and cost_basis > 0 and qty > 0:
            entry_price = cost_basis / qty
        if unrealized_pnl == 0 and market_value > 0 and cost_basis > 0:
            unrealized_pnl = market_value - cost_basis
        if unrealized_pnl_pct == 0 and cost_basis > 0:
            unrealized_pnl_pct = (unrealized_pnl / cost_basis) * 100

        # Enrich from yfinance
        info = yf_info.get(symbol, {})
        enriched = enrich_holding(symbol, info)

        # Bucket assignment
        ba = bucket_map.get(symbol, {})
        bucket = ba.get("bucket", "unassigned")

        total_market_value += market_value

        holdings.append(
            Holding(
                id=str(uuid.uuid4()),
                symbol=symbol,
                name=enriched["name"],
                sector=enriched["sector"],
                industry=enriched["industry"],
                asset_class=enriched["asset_class"],
                qty=qty,
                entry_price=entry_price,
                current_price=current_price,
                market_value=market_value,
                cost_basis=cost_basis,
                unrealized_pnl=unrealized_pnl,
                unrealized_pnl_pct=unrealized_pnl_pct,
                portfolio_weight=0.0,  # computed below
                bucket=bucket,
                side=side,
                change_today=change_today if change_today != 0 else None,
                change_today_pct=change_today_pct if change_today_pct != 0 else None,
            )
        )

    # Compute portfolio weights
    if total_market_value > 0:
        for h in holdings:
            h.portfolio_weight = (h.market_value / total_market_value) * 100

    # ── Aggregate portfolio metrics ──────────────────────────────
    total_cost_basis = sum(h.cost_basis for h in holdings)
    total_unrealized_pnl = sum(h.unrealized_pnl for h in holdings)
    total_unrealized_pnl_pct = (
        (total_unrealized_pnl / total_cost_basis) * 100
        if total_cost_basis > 0
        else 0.0
    )

    portfolio_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    return Portfolio(
        id=portfolio_id,
        upload_date=now,
        filename=filename,
        total_value=total_market_value,
        total_cost_basis=total_cost_basis,
        total_unrealized_pnl=total_unrealized_pnl,
        total_unrealized_pnl_pct=total_unrealized_pnl_pct,
        cash_balance=0.0,  # Alpaca positions CSV doesn't include cash; use account CSV
        buying_power=0.0,
        holdings=holdings,
    )
