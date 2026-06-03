export type InvestmentBucket = 'short-term' | '3-year' | '6-year' | '10-year' | 'unassigned'
export type ConvictionLevel = 'high' | 'medium' | 'low'
export type AssetClass = 'stock' | 'etf' | 'crypto' | 'other'

export interface Holding {
  id: string
  symbol: string
  name: string
  sector: string
  industry: string
  qty: number
  entryPrice: number
  currentPrice: number
  marketValue: number
  costBasis: number
  unrealizedPnl: number
  unrealizedPnlPct: number
  portfolioWeight: number
  bucket: InvestmentBucket
  side: 'long' | 'short'
  assetClass: AssetClass
  changeToday?: number
  changeTodayPct?: number
}

export interface Portfolio {
  id: string
  uploadDate: string
  filename: string
  totalValue: number
  totalCostBasis: number
  totalUnrealizedPnl: number
  totalUnrealizedPnlPct: number
  cashBalance: number
  buyingPower: number
  holdings: Holding[]
}

export interface PortfolioSnapshot {
  id: string
  uploadDate: string
  filename: string
  totalValue: number
  totalPnl: number
  totalPnlPct: number
  holdingsCount: number
}

export interface BucketAssignment {
  symbol: string
  bucket: InvestmentBucket
  conviction: ConvictionLevel
  thesis: string
  targetPrice?: number
  stopLoss?: number
  dateAssigned: string
}
