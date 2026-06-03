export interface RiskMetrics {
  sharpeRatio: number | null
  sortinoRatio: number | null
  beta: number | null
  alpha: number | null
  maxDrawdown: number | null
  annualizedVolatility: number | null
  var95: number | null
  calmarRatio: number | null
  treynorRatio: number | null
  informationRatio: number | null
  totalReturn: number | null
  annualizedReturn: number | null
  winRate: number | null
}

export interface PerformancePoint {
  date: string
  portfolioValue: number
  portfolioReturn: number
  spyReturn: number
  qqqReturn: number
  portfolioNormalized: number
  spyNormalized: number
  qqqNormalized: number
}

export interface SectorAllocation {
  sector: string
  weight: number
  sp500Weight: number
  deviation: number
  marketValue: number
  holdingCount: number
  holdings: string[]
  color: string
}

export interface DrawdownPoint {
  date: string
  drawdown: number
  portfolioValue: number
}

export interface BucketAnalytics {
  bucket: string
  label: string
  totalValue: number
  weight: number
  unrealizedPnl: number
  unrealizedPnlPct: number
  holdingsCount: number
  topHoldings: Array<{ symbol: string; weight: number; pnlPct: number }>
  riskLevel: 'low' | 'medium' | 'high' | 'very-high'
  color: string
}

export interface AIInsight {
  id: string
  type: 'opportunity' | 'risk' | 'rebalance' | 'info' | 'warning'
  title: string
  body: string
  confidence: number
  symbols: string[]
  action?: string
  generatedAt: string
}

export interface HoldingFundamentals {
  symbol: string
  name: string
  marketCap: number
  pe: number | null
  forwardPe: number | null
  pegRatio: number | null
  revenueGrowth: number | null
  earningsGrowth: number | null
  grossMargins: number | null
  operatingMargins: number | null
  fiftyTwoWeekHigh: number
  fiftyTwoWeekLow: number
  distanceFromHigh: number
  analystRating: string | null
  priceTarget: number | null
  dividendYield: number | null
}

export interface CorrelationMatrix {
  symbols: string[]
  matrix: number[][]
}

export interface WeeklyChange {
  symbol: string
  changeType: 'added' | 'removed' | 'increased' | 'decreased' | 'unchanged'
  previousQty: number
  currentQty: number
  previousValue: number
  currentValue: number
  pnlChange: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export interface WatchlistStock {
  symbol: string
  name: string
  action: 'BUY' | 'WATCH' | 'ADD_TO_POSITION'
  bucket: 'long-term' | 'medium-term' | 'tactical'
  thesis: string
  bullCase: string
  bearCase: string
  keyCatalysts: string[]
  keyRisks: string[]
  confidence: number
  suggestedPositionPct: number
  riskReward: string
  alreadyOwned: boolean
}

export interface TopStockPick {
  symbol: string
  name: string
  action: 'BUY' | 'ADD_TO_POSITION' | 'WATCH' | 'TRIM'
  bucket: 'long-term' | 'medium-term' | 'tactical'
  thesis: string
  bullCase: string
  bearCase: string
  keyCatalysts: string[]
  keyRisks: string[]
  confidence: number
  suggestedAmountUsd: number
  riskReward: string
  alreadyOwned: boolean
  entryZone?: string
  stopLoss?: string
  profitTarget?: string
  timeHorizon?: string
}

export interface TopStocksReport {
  picks: TopStockPick[]
  weeklySummary: string
  newCapitalPlan: string
  sectorsToAdd: string[]
  sectorsToTrim: string[]
  positionsToTrim: string[]
  generatedAt: string
}
