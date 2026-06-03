"""
Analytics computation engine.
Computes risk metrics, sector allocations, performance history,
drawdown, and correlation matrices using yfinance historical data.
"""
import json
from datetime import datetime, timezone, timedelta
from typing import Optional
import numpy as np
import pandas as pd
import yfinance as yf

from app.models.portfolio import (
    Portfolio,
    RiskMetrics,
    SectorAllocation,
    PerformancePoint,
    DrawdownPoint,
    BucketAnalytics,
    CorrelationMatrix,
    WeeklyChange,
)

RISK_FREE_RATE = 0.0525  # ~5.25% annualized (current Fed funds rate approx)
TRADING_DAYS = 252
WEEKS_PER_YEAR = 52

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

SP500_SECTOR_WEIGHTS = {
    "Technology": 28.5,
    "Healthcare": 13.1,
    "Financials": 13.0,
    "Consumer Discretionary": 10.5,
    "Communication Services": 8.9,
    "Industrials": 8.2,
    "Consumer Staples": 6.0,
    "Energy": 3.9,
    "Utilities": 2.4,
    "Real Estate": 2.2,
    "Materials": 2.1,
}

BUCKET_CONFIG = {
    "short-term": {"label": "Short-Term", "color": "#ff6b35", "risk_level": "very-high"},
    "3-year": {"label": "3-Year", "color": "#00b4d8", "risk_level": "high"},
    "6-year": {"label": "6-Year", "color": "#7c4dff", "risk_level": "medium"},
    "10-year": {"label": "10-Year", "color": "#00e676", "risk_level": "low"},
    "unassigned": {"label": "Unassigned", "color": "#484f58", "risk_level": "medium"},
}


def _get_historical_prices(
    symbols: list[str],
    period: str = "1y",
    benchmark_symbols: list[str] | None = None,
) -> pd.DataFrame:
    """Fetch adjusted close prices for symbols + benchmarks."""
    all_symbols = list(set(symbols + (benchmark_symbols or [])))
    try:
        data = yf.download(all_symbols, period=period, auto_adjust=True, progress=False)
        if isinstance(data.columns, pd.MultiIndex):
            prices = data["Close"]
        else:
            prices = data[["Close"]] if len(all_symbols) == 1 else data
        return prices.dropna(how="all")
    except Exception:
        return pd.DataFrame()


def compute_portfolio_returns(
    holdings: list,
    price_history: pd.DataFrame,
) -> pd.Series:
    """Compute weighted daily portfolio returns from price history."""
    total_value = sum(h.market_value for h in holdings)
    if total_value == 0:
        return pd.Series(dtype=float)

    weights = {h.symbol: h.market_value / total_value for h in holdings}
    portfolio_returns = pd.Series(0.0, index=price_history.index)

    for h in holdings:
        sym = h.symbol
        if sym not in price_history.columns:
            continue
        prices = price_history[sym].dropna()
        if len(prices) < 2:
            continue
        returns = prices.pct_change().dropna()
        weight = weights.get(sym, 0)
        portfolio_returns = portfolio_returns.add(returns * weight, fill_value=0)

    return portfolio_returns.dropna()


def compute_risk_metrics(
    portfolio: Portfolio,
    snapshots: list | None = None,
) -> RiskMetrics:
    """
    Compute comprehensive risk metrics using yfinance historical prices.
    Uses 1-year lookback weighted by current portfolio holdings.
    """
    symbols = [h.symbol for h in portfolio.holdings]
    if not symbols:
        return RiskMetrics()

    # Fetch prices
    price_history = _get_historical_prices(symbols, period="1y", benchmark_symbols=["SPY", "QQQ"])
    if price_history.empty or len(price_history) < 10:
        return RiskMetrics()

    portfolio_returns = compute_portfolio_returns(portfolio.holdings, price_history)
    if len(portfolio_returns) < 10:
        return RiskMetrics()

    # Benchmark returns
    spy_returns = price_history["SPY"].pct_change().dropna() if "SPY" in price_history.columns else None
    rf_daily = RISK_FREE_RATE / TRADING_DAYS
    excess_returns = portfolio_returns - rf_daily

    # Annualized stats
    ann_vol = portfolio_returns.std() * np.sqrt(TRADING_DAYS)
    ann_return = (1 + portfolio_returns.mean()) ** TRADING_DAYS - 1

    # Sharpe
    sharpe = (ann_return - RISK_FREE_RATE) / ann_vol if ann_vol > 0 else None

    # Sortino
    downside = portfolio_returns[portfolio_returns < 0]
    downside_std = downside.std() * np.sqrt(TRADING_DAYS) if len(downside) > 1 else None
    sortino = (ann_return - RISK_FREE_RATE) / downside_std if downside_std and downside_std > 0 else None

    # Beta & Alpha vs SPY
    beta, alpha, treynor = None, None, None
    if spy_returns is not None:
        aligned = pd.concat([portfolio_returns, spy_returns], axis=1).dropna()
        aligned.columns = ["port", "spy"]
        if len(aligned) > 10:
            cov_matrix = aligned.cov()
            spy_var = aligned["spy"].var()
            if spy_var > 0:
                beta = cov_matrix.loc["port", "spy"] / spy_var
                spy_ann = (1 + aligned["spy"].mean()) ** TRADING_DAYS - 1
                alpha = ann_return - (RISK_FREE_RATE + beta * (spy_ann - RISK_FREE_RATE))
                treynor = (ann_return - RISK_FREE_RATE) / beta if beta != 0 else None

    # Max drawdown
    cum_returns = (1 + portfolio_returns).cumprod()
    rolling_max = cum_returns.cummax()
    drawdowns = (cum_returns - rolling_max) / rolling_max
    max_drawdown = drawdowns.min()

    # Calmar
    calmar = ann_return / abs(max_drawdown) if max_drawdown != 0 else None

    # VaR 95%
    var_95 = float(np.percentile(portfolio_returns, 5))

    # Win rate
    win_rate = (portfolio_returns > 0).mean()

    # Total return from snapshot history (if available)
    total_return = None
    if snapshots and len(snapshots) >= 2:
        first_val = snapshots[-1].total_value if hasattr(snapshots[-1], "total_value") else None
        current_val = portfolio.total_value
        if first_val and first_val > 0:
            total_return = (current_val - first_val) / first_val

    # Information ratio
    information_ratio = None
    if spy_returns is not None:
        aligned = pd.concat([portfolio_returns, spy_returns], axis=1).dropna()
        aligned.columns = ["port", "spy"]
        active_returns = aligned["port"] - aligned["spy"]
        if active_returns.std() > 0:
            information_ratio = (active_returns.mean() * TRADING_DAYS) / (
                active_returns.std() * np.sqrt(TRADING_DAYS)
            )

    return RiskMetrics(
        sharpe_ratio=round(sharpe, 3) if sharpe else None,
        sortino_ratio=round(sortino, 3) if sortino else None,
        beta=round(beta, 3) if beta else None,
        alpha=round(alpha, 4) if alpha else None,
        max_drawdown=round(max_drawdown, 4) if max_drawdown else None,
        annualized_volatility=round(ann_vol, 4) if ann_vol else None,
        var_95=round(var_95, 4),
        calmar_ratio=round(calmar, 3) if calmar else None,
        treynor_ratio=round(treynor, 4) if treynor else None,
        information_ratio=round(information_ratio, 3) if information_ratio else None,
        total_return=round(total_return, 4) if total_return else None,
        annualized_return=round(ann_return, 4),
        win_rate=round(float(win_rate), 3),
    )


def compute_sector_allocation(portfolio: Portfolio) -> list[SectorAllocation]:
    """Compute sector allocation and deviation from S&P 500."""
    sector_map: dict[str, dict] = {}
    total_value = portfolio.total_value or 1.0

    for h in portfolio.holdings:
        sector = h.sector or "Other"
        if sector not in sector_map:
            sector_map[sector] = {"value": 0.0, "holdings": []}
        sector_map[sector]["value"] += h.market_value
        sector_map[sector]["holdings"].append(h.symbol)

    result = []
    for sector, data in sorted(sector_map.items(), key=lambda x: -x[1]["value"]):
        weight = (data["value"] / total_value) * 100
        sp500_weight = SP500_SECTOR_WEIGHTS.get(sector, 0.0)
        result.append(
            SectorAllocation(
                sector=sector,
                weight=round(weight, 2),
                sp500_weight=sp500_weight,
                deviation=round(weight - sp500_weight, 2),
                market_value=data["value"],
                holding_count=len(data["holdings"]),
                holdings=data["holdings"],
                color=SECTOR_COLORS.get(sector, SECTOR_COLORS["Other"]),
            )
        )
    return result


def compute_performance_history(snapshots: list) -> list[PerformancePoint]:
    """
    Compute performance history across weekly portfolio snapshots,
    normalized against SPY and QQQ benchmarks.
    """
    if len(snapshots) < 2:
        return []

    # Sort ascending
    sorted_snaps = sorted(snapshots, key=lambda s: s.upload_date)

    # Build portfolio value series
    dates = [s.upload_date[:10] for s in sorted_snaps]
    values = [s.total_value for s in sorted_snaps]

    # Fetch benchmark data
    start_date = dates[0]
    end_date = dates[-1]
    try:
        benchmarks = yf.download(
            ["SPY", "QQQ"],
            start=start_date,
            end=end_date,
            auto_adjust=True,
            progress=False,
        )
        spy_prices = benchmarks["Close"]["SPY"] if "Close" in benchmarks.columns.levels[0] else pd.Series()
        qqq_prices = benchmarks["Close"]["QQQ"] if "Close" in benchmarks.columns.levels[0] else pd.Series()
    except Exception:
        spy_prices = pd.Series()
        qqq_prices = pd.Series()

    base_portfolio = values[0]
    base_spy = float(spy_prices.iloc[0]) if not spy_prices.empty else 1.0
    base_qqq = float(qqq_prices.iloc[0]) if not qqq_prices.empty else 1.0

    points = []
    prev_value = base_portfolio

    for i, (date, value) in enumerate(zip(dates, values)):
        port_return = ((value - prev_value) / prev_value * 100) if prev_value > 0 else 0.0

        # Find nearest benchmark price
        spy_val = 1.0
        qqq_val = 1.0
        if not spy_prices.empty:
            nearest_spy = spy_prices.asof(pd.Timestamp(date)) if date in spy_prices.index else spy_prices.iloc[min(i, len(spy_prices) - 1)]
            spy_val = float(nearest_spy) if not pd.isna(nearest_spy) else base_spy
        if not qqq_prices.empty:
            nearest_qqq = qqq_prices.asof(pd.Timestamp(date)) if date in qqq_prices.index else qqq_prices.iloc[min(i, len(qqq_prices) - 1)]
            qqq_val = float(nearest_qqq) if not pd.isna(nearest_qqq) else base_qqq

        spy_return = ((spy_val - (spy_prices.asof(pd.Timestamp(dates[max(0, i - 1)])) if i > 0 and not spy_prices.empty else base_spy)) / base_spy * 100) if i > 0 else 0.0
        qqq_return = ((qqq_val - (qqq_prices.asof(pd.Timestamp(dates[max(0, i - 1)])) if i > 0 and not qqq_prices.empty else base_qqq)) / base_qqq * 100) if i > 0 else 0.0

        points.append(
            PerformancePoint(
                date=date,
                portfolio_value=value,
                portfolio_return=round(port_return, 3),
                spy_return=round(float(spy_return), 3),
                qqq_return=round(float(qqq_return), 3),
                portfolio_normalized=round((value / base_portfolio) * 100, 2),
                spy_normalized=round((spy_val / base_spy) * 100, 2),
                qqq_normalized=round((qqq_val / base_qqq) * 100, 2),
            )
        )
        prev_value = value

    return points


def compute_drawdown(snapshots: list) -> list[DrawdownPoint]:
    """Compute drawdown from peak across weekly snapshots."""
    if len(snapshots) < 2:
        return []

    sorted_snaps = sorted(snapshots, key=lambda s: s.upload_date)
    values = [s.total_value for s in sorted_snaps]
    dates = [s.upload_date[:10] for s in sorted_snaps]

    peak = values[0]
    result = []
    for date, value in zip(dates, values):
        if value > peak:
            peak = value
        drawdown = (value - peak) / peak if peak > 0 else 0.0
        result.append(DrawdownPoint(date=date, drawdown=round(drawdown, 4), portfolio_value=value))

    return result


def compute_bucket_analytics(
    portfolio: Portfolio,
    bucket_assignments: list[dict],
) -> list[BucketAnalytics]:
    """Compute per-bucket analytics."""
    bucket_map = {ba.get("symbol", "").upper(): ba.get("bucket", "unassigned") for ba in bucket_assignments}

    buckets: dict[str, list] = {k: [] for k in BUCKET_CONFIG}
    for h in portfolio.holdings:
        bucket = bucket_map.get(h.symbol, h.bucket.value if hasattr(h.bucket, "value") else h.bucket)
        if bucket not in buckets:
            bucket = "unassigned"
        buckets[bucket].append(h)

    total_value = portfolio.total_value or 1.0
    result = []

    for bucket_key, cfg in BUCKET_CONFIG.items():
        holdings = buckets.get(bucket_key, [])
        total_bucket_value = sum(h.market_value for h in holdings)
        total_pnl = sum(h.unrealized_pnl for h in holdings)
        total_cost = sum(h.cost_basis for h in holdings)
        pnl_pct = (total_pnl / total_cost * 100) if total_cost > 0 else 0.0

        top_holdings = sorted(
            [{"symbol": h.symbol, "weight": h.portfolio_weight, "pnl_pct": h.unrealized_pnl_pct} for h in holdings],
            key=lambda x: -x["weight"],
        )[:5]

        result.append(
            BucketAnalytics(
                bucket=bucket_key,
                label=cfg["label"],
                total_value=total_bucket_value,
                weight=(total_bucket_value / total_value) * 100,
                unrealized_pnl=total_pnl,
                unrealized_pnl_pct=pnl_pct,
                holdings_count=len(holdings),
                top_holdings=top_holdings,
                risk_level=cfg["risk_level"],
                color=cfg["color"],
            )
        )

    return result


def compute_correlation_matrix(portfolio: Portfolio) -> CorrelationMatrix:
    """Compute return correlation matrix for all portfolio holdings."""
    symbols = [h.symbol for h in portfolio.holdings if h.market_value > 0]
    if len(symbols) < 2:
        return CorrelationMatrix(symbols=symbols, matrix=[[1.0]])

    # Limit to top 20 holdings by weight
    top_holdings = sorted(portfolio.holdings, key=lambda h: -h.market_value)[:20]
    symbols = [h.symbol for h in top_holdings]

    prices = _get_historical_prices(symbols, period="1y")
    if prices.empty or len(prices) < 20:
        return CorrelationMatrix(symbols=symbols, matrix=[])

    available = [s for s in symbols if s in prices.columns]
    returns = prices[available].pct_change().dropna()
    corr = returns.corr()

    return CorrelationMatrix(
        symbols=available,
        matrix=corr.values.round(3).tolist(),
    )


def compute_weekly_changes(
    current: Portfolio,
    previous_holdings_json: str,
) -> list[WeeklyChange]:
    """Compute week-over-week position changes."""
    try:
        prev_holdings = json.loads(previous_holdings_json)
    except Exception:
        return []

    prev_map = {h["symbol"]: h for h in prev_holdings}
    curr_map = {h.symbol: h for h in current.holdings}

    changes = []

    # Added or changed positions
    for symbol, curr in curr_map.items():
        prev = prev_map.get(symbol)
        if prev is None:
            changes.append(WeeklyChange(
                symbol=symbol,
                change_type="added",
                previous_qty=0,
                current_qty=curr.qty,
                previous_value=0,
                current_value=curr.market_value,
                pnl_change=curr.unrealized_pnl,
            ))
        else:
            qty_diff = curr.qty - prev.get("qty", 0)
            val_diff = curr.market_value - prev.get("market_value", 0)
            if abs(qty_diff) > 0.001:
                changes.append(WeeklyChange(
                    symbol=symbol,
                    change_type="increased" if qty_diff > 0 else "decreased",
                    previous_qty=prev.get("qty", 0),
                    current_qty=curr.qty,
                    previous_value=prev.get("market_value", 0),
                    current_value=curr.market_value,
                    pnl_change=curr.unrealized_pnl - prev.get("unrealized_pnl", 0),
                ))

    # Removed positions
    for symbol, prev in prev_map.items():
        if symbol not in curr_map:
            changes.append(WeeklyChange(
                symbol=symbol,
                change_type="removed",
                previous_qty=prev.get("qty", 0),
                current_qty=0,
                previous_value=prev.get("market_value", 0),
                current_value=0,
                pnl_change=0,
            ))

    return changes
