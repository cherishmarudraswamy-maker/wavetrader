import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Portfolio, PortfolioSnapshot, BucketAssignment } from '@/types/portfolio'
import type { AIInsight, WatchlistStock, TopStocksReport } from '@/types/analytics'

interface PortfolioState {
  currentPortfolio: Portfolio | null
  setCurrentPortfolio: (portfolio: Portfolio) => void

  // Incremented every time a new CSV is confirmed — watched by all analytics pages
  uploadVersion: number
  bumpUploadVersion: () => void

  snapshots: PortfolioSnapshot[]
  addSnapshot: (snapshot: PortfolioSnapshot) => void
  clearSnapshots: () => void

  bucketAssignments: BucketAssignment[]
  setBucketAssignment: (assignment: BucketAssignment) => void
  bulkSetBucketAssignments: (assignments: BucketAssignment[]) => void

  insights: AIInsight[]
  setInsights: (insights: AIInsight[]) => void

  isLoading: boolean
  setIsLoading: (loading: boolean) => void

  lastUploadDate: string | null
  setLastUploadDate: (date: string) => void

  // Weekly watchlist — persisted with a date so it auto-refreshes each day
  watchlist: WatchlistStock[]
  watchlistDate: string | null  // ISO date string e.g. "2026-05-29"
  setWatchlist: (stocks: WatchlistStock[], date: string) => void

  // Top Stocks to Pick Today report — daily cache
  topStocksReport: TopStocksReport | null
  topStocksDate: string | null
  setTopStocksReport: (report: TopStocksReport, date: string) => void
}

export const usePortfolioStore = create<PortfolioState>()(
  persist(
    (set) => ({
      currentPortfolio: null,
      setCurrentPortfolio: (portfolio) => set({ currentPortfolio: portfolio }),

      uploadVersion: 0,
      bumpUploadVersion: () => set((state) => ({ uploadVersion: state.uploadVersion + 1 })),

      snapshots: [],
      addSnapshot: (snapshot) =>
        set((state) => ({
          snapshots: [snapshot, ...state.snapshots.filter((s) => s.id !== snapshot.id)].slice(0, 52),
        })),
      clearSnapshots: () => set({ snapshots: [] }),

      bucketAssignments: [],
      setBucketAssignment: (assignment) =>
        set((state) => ({
          bucketAssignments: [
            ...state.bucketAssignments.filter((a) => a.symbol !== assignment.symbol),
            assignment,
          ],
        })),
      bulkSetBucketAssignments: (assignments) => set({ bucketAssignments: assignments }),

      insights: [],
      setInsights: (insights) => set({ insights }),

      isLoading: false,
      setIsLoading: (loading) => set({ isLoading: loading }),

      lastUploadDate: null,
      setLastUploadDate: (date) => set({ lastUploadDate: date }),

      watchlist: [],
      watchlistDate: null,
      setWatchlist: (stocks, date) => set({ watchlist: stocks, watchlistDate: date }),

      topStocksReport: null,
      topStocksDate: null,
      setTopStocksReport: (report, date) => set({ topStocksReport: report, topStocksDate: date }),
    }),
    {
      name: 'wavetrader-storage',
      partialize: (state) => ({
        bucketAssignments: state.bucketAssignments,
        snapshots: state.snapshots,
        lastUploadDate: state.lastUploadDate,
        currentPortfolio: state.currentPortfolio,
        watchlist: state.watchlist,
        watchlistDate: state.watchlistDate,
        topStocksReport: state.topStocksReport,
        topStocksDate: state.topStocksDate,
      }),
    }
  )
)
