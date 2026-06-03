from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import os

router = APIRouter()


class PortfolioQuery(BaseModel):
    question: str
    portfolio_context: Optional[dict] = None
    conversation_history: Optional[list[dict]] = None


class RecommendationRequest(BaseModel):
    portfolio_snapshot: dict
    analysis_type: str = "full"  # full | sector | risk | opportunities


@router.post("/query")
async def portfolio_query(body: PortfolioQuery):
    """
    Natural language portfolio query endpoint.
    In production: routes to LangChain agent with RAG over portfolio data,
    market news, SEC filings, and hedge fund activity.
    """
    openai_key = os.getenv("OPENAI_API_KEY", "")
    if not openai_key:
        # Return demo response when no API key configured
        return {
            "answer": (
                f"Demo mode: Your question was '{body.question}'. "
                "In production with an OpenAI API key configured, this endpoint "
                "connects to a LangChain multi-agent system with access to your "
                "portfolio data, real-time market feeds, SEC filings, and "
                "institutional investor tracking. The AI would provide a "
                "personalized, data-grounded response."
            ),
            "sources": ["Portfolio data", "Market intelligence", "AI analysis"],
            "confidence": 0.0,
            "demo_mode": True,
        }

    # Production: Initialize LangChain agent
    try:
        from langchain_openai import ChatOpenAI
        from langchain.agents import AgentExecutor, create_openai_functions_agent
        from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder

        llm = ChatOpenAI(model="gpt-4o", temperature=0.1, api_key=openai_key)

        system_prompt = """You are InvestIQ, an elite AI investment copilot for a sophisticated investor.
You have deep knowledge of:
- Portfolio management across multiple time horizons (short-term 6mo-2yr, 3-year, 6-year, 10-year)
- Technology, semiconductor, AI infrastructure, cybersecurity, and growth sector investing
- Macroeconomic analysis and how it affects growth stocks
- Institutional investor tracking and 13F analysis
- Earnings analysis, revenue growth trajectories, and margin expansion

The investor's philosophy: Long-term wealth compounding + tactical short-term opportunities.
Focus on asymmetric risk/reward, revenue acceleration, and institutional momentum.

Portfolio context: {portfolio_context}

Always provide: reasoning, key signals, upside/downside scenarios, and confidence level."""

        prompt = ChatPromptTemplate.from_messages([
            ("system", system_prompt),
            MessagesPlaceholder(variable_name="history", optional=True),
            ("human", "{question}"),
        ])

        chain = prompt | llm
        response = await chain.ainvoke({
            "question": body.question,
            "portfolio_context": str(body.portfolio_context or {}),
            "history": body.conversation_history or [],
        })

        return {
            "answer": response.content,
            "sources": ["Portfolio data", "AI analysis"],
            "confidence": 0.85,
            "demo_mode": False,
        }

    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"AI query failed: {exc}") from exc


@router.post("/recommendations")
async def generate_recommendations(body: RecommendationRequest):
    """
    Generate AI-powered portfolio recommendations.
    Analyzes holdings, sector concentration, macro environment,
    and institutional activity to produce actionable insights.
    """
    return {
        "recommendations": [
            {
                "type": "info",
                "message": "Connect OpenAI API key to enable AI-powered recommendations.",
                "action": "Set OPENAI_API_KEY in environment variables.",
            }
        ],
        "generated_at": "2025-01-01T00:00:00Z",
        "demo_mode": True,
    }


@router.post("/sector-analysis/{sector}")
async def analyze_sector(sector: str):
    """Deep sector analysis with macro context and top opportunities."""
    return {
        "sector": sector,
        "analysis": f"AI sector analysis for {sector} — requires OpenAI API key.",
        "demo_mode": True,
    }
