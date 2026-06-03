"use client";

import { Bell, Search, RefreshCw } from "lucide-react";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { useAppStore } from "@/store/appStore";
import { cn } from "@/lib/utils";

export function TopBar({ title }: { title: string }) {
  const { portfolio, recommendations } = useAppStore();
  const activeAlerts = recommendations.filter((r) => !r.dismissed && r.priority === "high").length;
  const isPositive = portfolio.dayChangePct >= 0;

  return (
    <header className="flex h-14 items-center justify-between border-b border-[#2a3147] bg-[#0f1117]/80 px-5 backdrop-blur-sm">
      {/* Left: Title */}
      <div>
        <h1 className="text-sm font-semibold text-slate-200">{title}</h1>
      </div>

      {/* Center: Quick search */}
      <div className="hidden md:flex items-center gap-2 rounded-lg border border-[#2a3147] bg-[#161b27] px-3 py-1.5 text-xs text-slate-500 w-64">
        <Search className="h-3.5 w-3.5" />
        <span>Search tickers, news, insights…</span>
        <kbd className="ml-auto rounded bg-[#2a3147] px-1 py-0.5 text-[10px] font-mono">⌘K</kbd>
      </div>

      {/* Right: Portfolio summary + notifications */}
      <div className="flex items-center gap-4">
        {/* Day P&L */}
        <div className="hidden sm:block text-right">
          <div className="text-xs text-slate-500">Day P&L</div>
          <div className={cn("text-sm font-semibold", isPositive ? "text-emerald-400" : "text-red-400")}>
            {isPositive ? "+" : ""}{formatCurrency(portfolio.dayChange)} ({formatPercent(portfolio.dayChangePct)})
          </div>
        </div>

        {/* Total value */}
        <div className="hidden md:block text-right">
          <div className="text-xs text-slate-500">Portfolio Value</div>
          <div className="text-sm font-bold text-white">{formatCurrency(portfolio.totalValue)}</div>
        </div>

        {/* Refresh */}
        <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2a3147] text-slate-500 transition hover:border-indigo-500/30 hover:text-indigo-400">
          <RefreshCw className="h-3.5 w-3.5" />
        </button>

        {/* Alerts bell */}
        <button className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#2a3147] text-slate-500 transition hover:border-indigo-500/30 hover:text-indigo-400">
          <Bell className="h-3.5 w-3.5" />
          {activeAlerts > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
              {activeAlerts}
            </span>
          )}
        </button>

        {/* Avatar */}
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
          IV
        </div>
      </div>
    </header>
  );
}
