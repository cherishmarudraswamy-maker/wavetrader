// ─── Portfolio Types ──────────────────────────────────────────────────────────

export type InvestmentHorizon = "short-term" | "3-year" | "6-year" | "10-year";

export type ConvictionLevel = "high" | "medium" | "low" | "speculative";

export type Sector =
  | "Technology"
  | "Semiconductors"
  | "AI Infrastructure"
  | "Cloud Computing"
  | "Robotics"
  | "Cybersecurity"
  | "Advanced Manufacturing"
  | "Energy Infrastructure"
  | "Healthcare"
  | "Financials"
  | "Consumer"
  | "Emerging";

export interface Holding {
  id: string;
  ticker: string;
  name: string;
  sector: Sector;
  horizon: InvestmentHorizon;
  shares: number;
  entryPrice: number;
  currentPrice: number;
  marketValue: number;
  unrealizedGain: number;
  unrealizedGainPct: number;
  allocation: number; // % of total portfolio
  conviction: ConvictionLevel;
  thesis: string;
  addedAt: string; // ISO date
  tags: string[];
  logoUrl?: string;
}

export interface InvestmentBucket {
  id: InvestmentHorizon;
  label: string;
  description: string;
  totalValue: number;
  allocation: number; // % of portfolio
  holdings: Holding[];
  targetAllocation: number;
  riskProfile: "conservative" | "moderate" | "aggressive" | "speculative";
  expectedReturn: number; // annualized %
  benchmarkReturn: number;
  ytdReturn: number;
  color: string;
}

export interface Portfolio {
  totalValue: number;
  cashPosition: number;
  totalCost: number;
  totalGain: number;
  totalGainPct: number;
  dayChange: number;
  dayChangePct: number;
  ytdReturn: number;
  buckets: InvestmentBucket[];
  lastUpdated: string;
}

// ─── Market Intelligence Types ────────────────────────────────────────────────

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  sentiment: "positive" | "negative" | "neutral";
  relevanceScore: number;
  tickers: string[];
  sectors: Sector[];
  publishedAt: string;
  aiSummary?: string;
}

export interface InstitutionalActivity {
  id: string;
  fund: string;
  manager: string;
  action: "buy" | "sell" | "increase" | "decrease" | "new-position" | "exit";
  ticker: string;
  companyName: string;
  sharesChanged: number;
  valueChanged: number;
  percentPortfolio: number;
  filingDate: string;
  quarter: string;
  logoUrl?: string;
}

export interface MacroIndicator {
  id: string;
  name: string;
  value: number;
  previousValue: number;
  change: number;
  changePct: number;
  unit: string;
  category: "rates" | "inflation" | "growth" | "employment" | "market";
  trend: "up" | "down" | "flat";
  impact: "bullish" | "bearish" | "neutral";
  updatedAt: string;
}

export interface EarningsEvent {
  id: string;
  ticker: string;
  companyName: string;
  sector: Sector;
  reportDate: string;
  estimatedEPS: number;
  actualEPS?: number;
  estimatedRevenue: number;
  actualRevenue?: number;
  beatMissed?: "beat" | "missed" | "in-line";
  guidance?: "raised" | "lowered" | "maintained" | "withdrawn";
  isInPortfolio: boolean;
  importance: "high" | "medium" | "low";
}

// ─── AI Recommendation Types ──────────────────────────────────────────────────

export type RecommendationType =
  | "buy"
  | "sell"
  | "trim"
  | "hold"
  | "rebalance"
  | "alert"
  | "opportunity";

export interface AIRecommendation {
  id: string;
  type: RecommendationType;
  ticker?: string;
  companyName?: string;
  title: string;
  reasoning: string;
  signals: string[];
  upside?: number;
  downside?: number;
  confidence: number; // 0-100
  priority: "high" | "medium" | "low";
  horizon: InvestmentHorizon;
  sector?: Sector;
  generatedAt: string;
  expiresAt?: string;
  dismissed?: boolean;
}

export interface PortfolioSimulation {
  scenario: "bull" | "base" | "bear";
  label: string;
  finalValue: number;
  totalReturn: number;
  annualizedReturn: number;
  probability: number;
  assumptions: string[];
}

// ─── Watchlist Types ──────────────────────────────────────────────────────────

export interface WatchlistItem {
  id: string;
  ticker: string;
  name: string;
  sector: Sector;
  currentPrice: number;
  priceChange: number;
  priceChangePct: number;
  targetPrice?: number;
  revenueGrowthYoy?: number;
  grossMargin?: number;
  marketCap?: number;
  targetHorizon: InvestmentHorizon;
  addedAt: string;
  notes?: string;
  alertPrice?: number;
  conviction: ConvictionLevel;
  catalysts: string[];
}

// ─── Chart / UI Types ─────────────────────────────────────────────────────────

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

export interface SectorAllocationData {
  sector: string;
  value: number;
  percentage: number;
  color: string;
  change: number;
}

export interface PerformanceData {
  date: string;
  portfolio: number;
  sp500: number;
  nasdaq: number;
}

// ─── Hedge Fund Tracker ───────────────────────────────────────────────────────

export interface HedgeFund {
  id: string;
  name: string;
  manager: string;
  aum: number; // USD billions
  strategy: string;
  topHoldings: string[];
  recentActivity: InstitutionalActivity[];
  quarterlyReturn?: number;
  ytdReturn?: number;
  lastFiling?: string;
}
