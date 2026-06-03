import { create } from "zustand";
import type {
  Portfolio,
  AIRecommendation,
  NewsItem,
  InstitutionalActivity,
  MacroIndicator,
  WatchlistItem,
  EarningsEvent,
} from "@/lib/types";
import {
  MOCK_PORTFOLIO,
  MOCK_RECOMMENDATIONS,
  MOCK_NEWS,
  MOCK_INSTITUTIONAL,
  MOCK_MACRO,
  MOCK_WATCHLIST,
  MOCK_EARNINGS,
} from "@/lib/mockData";

interface AppState {
  // Portfolio
  portfolio: Portfolio;
  // Market Intelligence
  news: NewsItem[];
  institutionalActivity: InstitutionalActivity[];
  macroIndicators: MacroIndicator[];
  // AI Copilot
  recommendations: AIRecommendation[];
  // Watchlist
  watchlist: WatchlistItem[];
  // Earnings
  earnings: EarningsEvent[];
  // UI State
  activeTab: string;
  sidebarCollapsed: boolean;
  // Actions
  setActiveTab: (tab: string) => void;
  toggleSidebar: () => void;
  dismissRecommendation: (id: string) => void;
  addToWatchlist: (item: WatchlistItem) => void;
  removeFromWatchlist: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  portfolio: MOCK_PORTFOLIO,
  news: MOCK_NEWS,
  institutionalActivity: MOCK_INSTITUTIONAL,
  macroIndicators: MOCK_MACRO,
  recommendations: MOCK_RECOMMENDATIONS,
  watchlist: MOCK_WATCHLIST,
  earnings: MOCK_EARNINGS,
  activeTab: "dashboard",
  sidebarCollapsed: false,

  setActiveTab: (tab) => set({ activeTab: tab }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  dismissRecommendation: (id) =>
    set((state) => ({
      recommendations: state.recommendations.map((r) =>
        r.id === id ? { ...r, dismissed: true } : r
      ),
    })),
  addToWatchlist: (item) =>
    set((state) => ({ watchlist: [...state.watchlist, item] })),
  removeFromWatchlist: (id) =>
    set((state) => ({
      watchlist: state.watchlist.filter((w) => w.id !== id),
    })),
}));
