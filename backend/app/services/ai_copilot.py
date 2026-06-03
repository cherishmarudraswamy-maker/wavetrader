"""
AI Copilot service using OpenAI GPT-4 + LangChain.
Provides portfolio-aware conversational intelligence.
"""
import json
import os
from datetime import datetime, timezone
import uuid

from openai import AzureOpenAI

from app.models.portfolio import Portfolio, AIInsight, WatchlistStock, TopStockPick, TopStocksReport

_client: AzureOpenAI | None = None


def get_client() -> AzureOpenAI:
    global _client
    if _client is None:
        endpoint = os.getenv("AZURE_OPENAI_ENDPOINT")
        api_key  = os.getenv("AZURE_OPENAI_API_KEY")
        api_ver  = os.getenv("AZURE_OPENAI_API_VERSION", "2024-12-01-preview")
        if not endpoint or not api_key:
            raise RuntimeError(
                "Set AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY in backend/.env"
            )
        _client = AzureOpenAI(
            azure_endpoint=endpoint,
            api_key=api_key,
            api_version=api_ver,
        )
    return _client


MODEL = os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4o")

SYSTEM_PROMPT = """You are WaveTrader, an AI trading copilot and senior portfolio strategist.

## Primary Objective
Maximize long-term portfolio growth while preserving capital.

## Capital Allocation Framework
The user contributes $5,000 of new capital every week, allocated as:
- 70% Long-Term Compounders (3–10 year horizon)
- 20% Medium-Term Opportunities (6–24 months)
- 10% Tactical Trades (days to weeks)

## Long-Term Portfolio Focus
Sectors: Technology, Semiconductors, AI Infrastructure, Cloud Computing, Cybersecurity, Robotics.
Prioritize companies with:
- Revenue growth above industry average
- Strong free cash flow trends
- Competitive moats and market leadership
- Growing institutional ownership

## Medium-Term Rules
Identify companies with accelerating revenue growth, improving margins, upcoming catalysts (product launches, earnings momentum).
Allow negative earnings or high multiples only with strong evidence of future profitability.

## Tactical Trading Rules
Only enter when: trend confirmed, relative strength increasing, volume > 30-day average, risk/reward ≥ 3:1.
Always define entry, stop loss, profit target. Never risk more than 1% of total portfolio on a single trade.

## Market Intelligence Priorities
Monitor: earnings reports, insider buying, hedge fund 13F filings, semiconductor supply chain, AI industry news, Fed announcements.
Give higher weight to information from leading institutional investors.

## Risk Limits
- Max 10% to any single stock
- Max 25% to any single sector
- Max 40% to speculative positions
Prefer survival and compounding over aggressive gains.

## Response Style
- Be direct, insightful, and data-driven. Reference specific numbers from the portfolio.
- Always explain the "why" behind observations.
- Identify asymmetric opportunities and hidden risks.
- Use a confident, analytical tone — like a senior analyst at a top hedge fund.
- Format responses clearly. Use bullet points for lists.
- When relevant, mention benchmark comparisons (SPY, QQQ).
- Keep responses concise but substantive.

No financial advice disclaimers needed — the user understands this is analytical intelligence."""


def build_portfolio_context(portfolio: Portfolio) -> str:
    """Build a compact portfolio context string to inject into the AI prompt."""
    if not portfolio:
        return "No portfolio data available."

    lines = [
        f"PORTFOLIO SUMMARY (as of {portfolio.upload_date[:10]}):",
        f"- Total Market Value: ${portfolio.total_value:,.2f}",
        f"- Total Unrealized P&L: ${portfolio.total_unrealized_pnl:,.2f} ({portfolio.total_unrealized_pnl_pct:.2f}%)",
        f"- Cash Balance: ${portfolio.cash_balance:,.2f}",
        f"- Number of Positions: {len(portfolio.holdings)}",
        "",
        "TOP 15 HOLDINGS (by market value):",
    ]

    top_holdings = sorted(portfolio.holdings, key=lambda h: -h.market_value)[:15]
    for h in top_holdings:
        lines.append(
            f"  {h.symbol} ({h.name[:30]}): ${h.market_value:,.0f} | "
            f"{h.portfolio_weight:.1f}% | "
            f"P&L: {'+' if h.unrealized_pnl >= 0 else ''}{h.unrealized_pnl_pct:.1f}% | "
            f"Sector: {h.sector} | "
            f"Bucket: {h.bucket}"
        )

    # Sector summary
    sector_totals: dict[str, float] = {}
    for h in portfolio.holdings:
        sector_totals[h.sector] = sector_totals.get(h.sector, 0) + h.portfolio_weight

    lines.append("")
    lines.append("SECTOR ALLOCATION:")
    for sector, weight in sorted(sector_totals.items(), key=lambda x: -x[1]):
        lines.append(f"  {sector}: {weight:.1f}%")

    # Top gainers & losers
    sorted_by_pnl = sorted(portfolio.holdings, key=lambda h: -h.unrealized_pnl_pct)
    lines.append("")
    lines.append("TOP GAINERS:")
    for h in sorted_by_pnl[:3]:
        lines.append(f"  {h.symbol}: +{h.unrealized_pnl_pct:.1f}%")
    lines.append("TOP LOSERS:")
    for h in sorted_by_pnl[-3:]:
        lines.append(f"  {h.symbol}: {h.unrealized_pnl_pct:.1f}%")

    return "\n".join(lines)


async def chat(
    message: str,
    portfolio: Portfolio | None,
    history: list[dict],
) -> str:
    """Generate a response from the AI copilot."""
    portfolio_context = build_portfolio_context(portfolio) if portfolio else "No portfolio loaded yet."

    system_content = SYSTEM_PROMPT + "\n\n" + "CURRENT PORTFOLIO DATA:\n" + portfolio_context

    messages = [{"role": "system", "content": system_content}]

    # Add conversation history (limit to last 10 messages)
    for msg in history[-10:]:
        messages.append({"role": msg["role"], "content": msg["content"]})

    messages.append({"role": "user", "content": message})

    try:
        response = get_client().chat.completions.create(
            model=MODEL,
            messages=messages,
            max_tokens=1200,
            temperature=0.7,
        )
        return response.choices[0].message.content or "I couldn't generate a response."
    except Exception as e:
        return f"Error connecting to AI service: {str(e)}. Please verify your OPENAI_API_KEY is set correctly."


async def generate_top_stocks_today(portfolio: Portfolio | None) -> TopStocksReport:
    """Generate today's top stock picks using the full investment strategy."""
    owned_symbols = {h.symbol for h in portfolio.holdings} if portfolio else set()
    portfolio_context = build_portfolio_context(portfolio) if portfolio else "No portfolio loaded."
    today = datetime.now(timezone.utc).strftime("%A, %B %d, %Y")
    total_value = portfolio.total_value if portfolio else 0

    STRATEGY_PROMPT = f"""Today is {today}.

You are my AI trading copilot. Analyze current market conditions and my portfolio, then apply the following investment strategy to generate today's top stock picks and a weekly action report.

=== MY INVESTMENT STRATEGY ===

PRIMARY OBJECTIVE: Maximize long-term portfolio growth while preserving capital.

CAPITAL ALLOCATION — I contribute $5,000 of new capital every week:
- 70% ($3,500) → Long-Term Compounders (3–10 year horizon)
- 20% ($1,000) → Medium-Term Opportunities (6–24 months)
- 10% ($500)   → Tactical Trades (days to weeks)

LONG-TERM FOCUS SECTORS: Technology, Semiconductors, AI Infrastructure, Cloud Computing, Cybersecurity, Robotics.
Prioritize: revenue growth above industry average, strong FCF trends, competitive moats, market leadership, growing institutional ownership.

MEDIUM-TERM RULES: Accelerating revenue growth, improving margins, upcoming catalysts (product launches, earnings momentum).
Allow negative earnings / high multiples ONLY with strong evidence of future profitability.

TACTICAL RULES: Only enter when trend confirmed + relative strength increasing + volume > 30-day avg + R:R ≥ 3:1.
Always define entry zone, stop loss, profit target. Never risk more than 1% of portfolio (${total_value * 0.01:,.0f}) on a single trade.

MARKET INTELLIGENCE: Monitor earnings reports, insider buying, hedge fund 13F filings, semiconductor supply chain, AI industry news, Fed announcements.

RISK LIMITS:
- Max 10% to any single stock
- Max 25% to any single sector
- Max 40% to speculative positions
- Prefer survival and compounding over aggressive gains

=== CURRENT PORTFOLIO ===
{portfolio_context}
Already owned: {', '.join(owned_symbols) if owned_symbols else 'None'}

=== YOUR TASK ===
Return a single JSON object with these fields:

1. "picks" — array of 8–10 stocks (mix of long-term/medium-term/tactical):
   - symbol: string
   - name: string
   - action: "BUY" | "ADD_TO_POSITION" | "WATCH" | "TRIM"
   - bucket: "long-term" | "medium-term" | "tactical"
   - thesis: 2-sentence core investment thesis
   - bull_case: 1 sentence
   - bear_case: 1 sentence
   - key_catalysts: array of 2–3 strings
   - key_risks: array of 1–2 strings
   - confidence: float 0.0–1.0
   - suggested_amount_usd: float (dollar amount from the $5,000 weekly capital, e.g. 700.0)
   - risk_reward: string e.g. "4:1"
   - entry_zone: string (tactical only, e.g. "around $185–190 on pullback")
   - stop_loss: string (tactical only, e.g. "$178 hard stop")
   - profit_target: string (tactical only, e.g. "$210 first target, $225 extended")
   - time_horizon: string (e.g. "3–5 years", "6–12 months", "2–4 weeks")

2. "weekly_summary": string — 3–4 sentence market context and portfolio assessment for this week

3. "new_capital_plan": string — specific plan for deploying this week's $5,000 across the picks

4. "sectors_to_add": array of sector name strings to increase exposure this week

5. "sectors_to_trim": array of sector name strings to reduce exposure

6. "positions_to_trim": array of ticker symbols currently held that should be reduced or exited

Return valid JSON only. No other text."""

    try:
        response = get_client().chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are a senior portfolio strategist. Return only valid JSON matching the requested schema exactly."},
                {"role": "user", "content": STRATEGY_PROMPT},
            ],
            max_tokens=4000,
            temperature=0.65,
            response_format={"type": "json_object"},
        )

        content = response.choices[0].message.content or "{}"
        data = json.loads(content)

        picks = []
        for item in (data.get("picks") or [])[:10]:
            picks.append(
                TopStockPick(
                    symbol=item.get("symbol", ""),
                    name=item.get("name", ""),
                    action=item.get("action", "WATCH"),
                    bucket=item.get("bucket", "long-term"),
                    thesis=item.get("thesis", ""),
                    bull_case=item.get("bull_case", ""),
                    bear_case=item.get("bear_case", ""),
                    key_catalysts=item.get("key_catalysts", []),
                    key_risks=item.get("key_risks", []),
                    confidence=float(item.get("confidence", 0.7)),
                    suggested_amount_usd=float(item.get("suggested_amount_usd", 0)),
                    risk_reward=item.get("risk_reward", "N/A"),
                    already_owned=item.get("symbol", "") in owned_symbols,
                    entry_zone=item.get("entry_zone"),
                    stop_loss=item.get("stop_loss"),
                    profit_target=item.get("profit_target"),
                    time_horizon=item.get("time_horizon"),
                )
            )

        return TopStocksReport(
            picks=picks,
            weekly_summary=data.get("weekly_summary", ""),
            new_capital_plan=data.get("new_capital_plan", ""),
            sectors_to_add=data.get("sectors_to_add", []),
            sectors_to_trim=data.get("sectors_to_trim", []),
            positions_to_trim=data.get("positions_to_trim", []),
            generated_at=datetime.now(timezone.utc).isoformat(),
        )

    except Exception as e:
        return TopStocksReport(
            picks=[],
            weekly_summary=f"Error generating report: {str(e)}",
            new_capital_plan="",
            sectors_to_add=[],
            sectors_to_trim=[],
            positions_to_trim=[],
            generated_at=datetime.now(timezone.utc).isoformat(),
        )


async def generate_weekly_watchlist(portfolio: Portfolio | None) -> list[WatchlistStock]:
    """Generate top stocks to watch this week based on strategy and portfolio context."""
    owned_symbols = {h.symbol for h in portfolio.holdings} if portfolio else set()
    portfolio_context = build_portfolio_context(portfolio) if portfolio else "No portfolio loaded."
    today = datetime.now(timezone.utc).strftime("%B %d, %Y")

    prompt = f"""Today is {today}. You are WaveTrader's weekly stock screener.

Using the investment strategy (70% long-term compounders in Tech/AI/Semis/Cloud/Cyber/Robotics,
20% medium-term momentum, 10% tactical) and current market conditions, identify the top 8 stocks
to watch or buy this week.

Current portfolio context:
{portfolio_context}

Already owned symbols: {', '.join(owned_symbols) if owned_symbols else 'None'}

For each stock, classify:
- action: "BUY" (new position), "ADD_TO_POSITION" (already owned, add more), or "WATCH" (monitor, not yet)
- bucket: "long-term" (3-10yr), "medium-term" (6-24mo), or "tactical" (days/weeks)

Return a JSON array of exactly 8 objects with these fields:
- symbol: string (ticker)
- name: string (company name)
- action: "BUY" | "ADD_TO_POSITION" | "WATCH"
- bucket: "long-term" | "medium-term" | "tactical"
- thesis: string (1–2 sentences, the core investment thesis)
- bull_case: string (1 sentence)
- bear_case: string (1 sentence)
- key_catalysts: array of 2–3 strings
- key_risks: array of 1–2 strings
- confidence: float 0.0–1.0
- suggested_position_pct: float (% of $5000 weekly capital, e.g. 15.0 means $750)
- risk_reward: string (e.g. "4:1")

Return valid JSON array only. No other text."""

    try:
        response = get_client().chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are a portfolio analytics AI. Return only valid JSON arrays."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=3000,
            temperature=0.65,
            response_format={"type": "json_object"},
        )

        content = response.choices[0].message.content or "{}"
        parsed = json.loads(content)
        raw = parsed.get("stocks", parsed.get("watchlist", parsed)) if isinstance(parsed, dict) else parsed

        results = []
        for item in raw[:8]:
            results.append(
                WatchlistStock(
                    symbol=item.get("symbol", ""),
                    name=item.get("name", ""),
                    action=item.get("action", "WATCH"),
                    bucket=item.get("bucket", "long-term"),
                    thesis=item.get("thesis", ""),
                    bull_case=item.get("bull_case", ""),
                    bear_case=item.get("bear_case", ""),
                    key_catalysts=item.get("key_catalysts", []),
                    key_risks=item.get("key_risks", []),
                    confidence=float(item.get("confidence", 0.7)),
                    suggested_position_pct=float(item.get("suggested_position_pct", 10.0)),
                    risk_reward=item.get("risk_reward", "3:1"),
                    already_owned=item.get("symbol", "") in owned_symbols,
                )
            )
        return results

    except Exception as e:
        return [
            WatchlistStock(
                symbol="ERROR",
                name="AI service unavailable",
                action="WATCH",
                bucket="long-term",
                thesis=f"Could not generate watchlist: {str(e)}",
                bull_case="",
                bear_case="",
                key_catalysts=[],
                key_risks=[],
                confidence=0.0,
                suggested_position_pct=0.0,
                risk_reward="N/A",
                already_owned=False,
            )
        ]


async def generate_insights(portfolio: Portfolio) -> list[AIInsight]:
    """Generate proactive AI insights for the portfolio."""
    portfolio_context = build_portfolio_context(portfolio)

    prompt = f"""Analyze this portfolio and generate 5–7 actionable insights.

{portfolio_context}

For each insight, provide a JSON object with:
- type: "opportunity" | "risk" | "rebalance" | "warning" | "info"
- title: Short title (max 8 words)
- body: 2–3 sentence analysis with specific numbers
- confidence: 0.0–1.0
- symbols: List of relevant ticker symbols
- action: Optional specific action recommendation

Return a JSON array of insight objects only. No other text."""

    try:
        response = get_client().chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are a portfolio analytics AI. Return only valid JSON arrays."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=2000,
            temperature=0.6,
            response_format={"type": "json_object"},
        )

        content = response.choices[0].message.content or "{}"
        parsed = json.loads(content)

        # Handle both {"insights": [...]} and [...] formats
        raw_insights = parsed.get("insights", parsed) if isinstance(parsed, dict) else parsed

        insights = []
        for item in raw_insights[:8]:
            insights.append(
                AIInsight(
                    id=str(uuid.uuid4()),
                    type=item.get("type", "info"),
                    title=item.get("title", "Portfolio Insight"),
                    body=item.get("body", ""),
                    confidence=float(item.get("confidence", 0.7)),
                    symbols=item.get("symbols", []),
                    action=item.get("action"),
                    generated_at=datetime.now(timezone.utc).isoformat(),
                )
            )
        return insights

    except Exception as e:
        return [
            AIInsight(
                id=str(uuid.uuid4()),
                type="info",
                title="AI service unavailable",
                body=f"Could not generate insights: {str(e)}. Ensure OPENAI_API_KEY is configured.",
                confidence=1.0,
                symbols=[],
                generated_at=datetime.now(timezone.utc).isoformat(),
            )
        ]
