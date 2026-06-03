import axios from 'axios'
import type { Portfolio, PortfolioSnapshot, BucketAssignment } from '@/types/portfolio'
import type {
  RiskMetrics,
  SectorAllocation,
  PerformancePoint,
  DrawdownPoint,
  AIInsight,
  BucketAnalytics,
  CorrelationMatrix,
  WeeklyChange,
  HoldingFundamentals,
  ChatMessage,
  WatchlistStock,
  TopStocksReport,
} from '@/types/analytics'

// ── snake_case → camelCase deep transform ────────────────────────────────────
function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
}

function transformKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(transformKeys)
  if (obj !== null && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([k, v]) => [
        snakeToCamel(k),
        transformKeys(v),
      ])
    )
  }
  return obj
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  timeout: 90000,
})

api.interceptors.response.use(
  (response) => {
    response.data = transformKeys(response.data)
    return response
  },
  (error) => {
    const message = error.response?.data?.detail || error.message || 'Request failed'
    return Promise.reject(new Error(message))
  }
)

export const portfolioApi = {
  upload: async (file: File, bucketAssignments?: BucketAssignment[]): Promise<Portfolio> => {
    const formData = new FormData()
    formData.append('file', file)
    if (bucketAssignments?.length) {
      formData.append('bucket_assignments', JSON.stringify(bucketAssignments))
    }
    const res = await api.post<Portfolio>('/portfolio/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  getSnapshots: async (): Promise<PortfolioSnapshot[]> => {
    const res = await api.get<PortfolioSnapshot[]>('/portfolio/snapshots')
    return res.data
  },

  getPortfolio: async (id: string): Promise<Portfolio> => {
    const res = await api.get<Portfolio>(`/portfolio/${id}`)
    return res.data
  },

  getLatest: async (): Promise<Portfolio | null> => {
    try {
      const res = await api.get<Portfolio>('/portfolio/latest')
      return res.data
    } catch {
      return null
    }
  },

  getWeeklyChanges: async (currentId: string, previousId: string): Promise<WeeklyChange[]> => {
    const res = await api.get<WeeklyChange[]>(
      `/portfolio/changes?current_id=${currentId}&previous_id=${previousId}`
    )
    return res.data
  },

  deleteSnapshot: async (id: string): Promise<void> => {
    await api.delete(`/portfolio/${id}`)
  },
}

export const analyticsApi = {
  getRiskMetrics: async (): Promise<RiskMetrics> => {
    const res = await api.get<RiskMetrics>('/analytics/risk')
    return res.data
  },

  getPerformanceHistory: async (): Promise<PerformancePoint[]> => {
    const res = await api.get<PerformancePoint[]>('/analytics/performance')
    return res.data
  },

  getSectorAllocation: async (): Promise<SectorAllocation[]> => {
    const res = await api.get<SectorAllocation[]>('/analytics/sectors')
    return res.data
  },

  getDrawdown: async (): Promise<DrawdownPoint[]> => {
    const res = await api.get<DrawdownPoint[]>('/analytics/drawdown')
    return res.data
  },

  getBucketAnalytics: async (
    assignments: BucketAssignment[]
  ): Promise<BucketAnalytics[]> => {
    const res = await api.post<BucketAnalytics[]>('/analytics/buckets', {
      assignments,
    })
    return res.data
  },

  getCorrelationMatrix: async (): Promise<CorrelationMatrix> => {
    const res = await api.get<CorrelationMatrix>('/analytics/correlation')
    return res.data
  },

  getHoldingFundamentals: async (symbols: string[]): Promise<HoldingFundamentals[]> => {
    const res = await api.post<HoldingFundamentals[]>('/analytics/fundamentals', { symbols })
    return res.data
  },
}

export const copilotApi = {
  chat: async (
    message: string,
    history: ChatMessage[]
  ): Promise<string> => {
    const res = await api.post<{ response: string }>('/copilot/chat', {
      message,
      history: history.map((m) => ({ role: m.role, content: m.content })),
    })
    return res.data.response
  },

  generateInsights: async (): Promise<AIInsight[]> => {
    const res = await api.post<AIInsight[]>('/copilot/insights')
    return res.data
  },

  getWeeklyWatchlist: async (): Promise<WatchlistStock[]> => {
    const res = await api.get<WatchlistStock[]>('/copilot/watchlist')
    return res.data
  },

  getTopStocksToday: async (): Promise<TopStocksReport> => {
    const res = await api.get<TopStocksReport>('/copilot/top-stocks')
    return res.data
  },
}

export const hedgeFundApi = {
  getManagers: async (): Promise<HedgeFundManager[]> => {
    const res = await api.get<HedgeFundManager[]>('/hedge-funds/managers')
    return res.data
  },

  getHoldings: async (managerId: string): Promise<HedgeFundHolding[]> => {
    const res = await api.get<{ manager_id: string; holdings: HedgeFundHolding[] }>(
      `/hedge-funds/${managerId}/holdings`
    )
    return res.data.holdings
  },

  compare: async (managerId: string, symbols: string[]): Promise<HedgeFundCompare> => {
    const res = await api.get<HedgeFundCompare>(
      `/hedge-funds/${managerId}/compare?symbols=${symbols.join(',')}`
    )
    return res.data
  },
}

export const marketApi = {
  getChartData: async (
    symbol: string,
    period = '1y',
    interval = '1d'
  ): Promise<{ symbol: string; candles: OHLCVBar[] }> => {
    const res = await api.get<{ symbol: string; candles: OHLCVBar[] }>(
      `/market/chart/${symbol}?period=${period}&interval=${interval}`
    )
    return res.data
  },
}

// ── Hedge fund types (local to api.ts, exported for page use) ────────────────
export interface HedgeFundManager {
  id: string
  name: string
  cik: string
  style: string
}

export interface HedgeFundHolding {
  name: string
  cusip: string
  market_value: number
  shares: number
  weight_pct: number
  put_call?: string
  investment_discretion?: string
}

export interface HedgeFundCompare {
  manager_id: string
  overlap: (HedgeFundHolding & { user_symbol: string })[]
  missing: HedgeFundHolding[]
  total_hf_positions: number
  overlap_count: number
}

export interface OHLCVBar {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}
