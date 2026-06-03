"use client";

import { TrendingUp, TrendingDown, DollarSign, Percent, Activity } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StatBadge } from "@/components/ui/Badge";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { useAppStore } from "@/store/appStore";

export function PortfolioSummaryBar() {
  const { portfolio } = useAppStore();

  const stats = [
    {
      label: "Total Portfolio Value",
      value: formatCurrency(portfolio.totalValue),
      sub: `${formatCurrency(portfolio.cashPosition)} cash`,
      change: portfolio.dayChangePct,
      changeLabel: "today",
      icon: DollarSign,
      color: "indigo",
    },
    {
      label: "Total Unrealized Gain",
      value: formatCurrency(portfolio.totalGain),
      sub: `Cost basis ${formatCurrency(portfolio.totalCost)}`,
      change: portfolio.totalGainPct,
      changeLabel: "all-time",
      icon: TrendingUp,
      color: "emerald",
    },
    {
      label: "YTD Return",
      value: formatPercent(portfolio.ytdReturn),
      sub: "vs S&P 500 +24.1%",
      change: portfolio.ytdReturn - 24.1,
      changeLabel: "vs benchmark",
      icon: Percent,
      color: portfolio.ytdReturn >= 24.1 ? "emerald" : "amber",
    },
    {
      label: "Day Change",
      value: `${portfolio.dayChangePct >= 0 ? "+" : ""}${formatCurrency(portfolio.dayChange)}`,
      sub: formatPercent(portfolio.dayChangePct),
      change: portfolio.dayChangePct,
      changeLabel: "today",
      icon: portfolio.dayChangePct >= 0 ? TrendingUp : TrendingDown,
      color: portfolio.dayChangePct >= 0 ? "emerald" : "red",
    },
    {
      label: "Active Positions",
      value: portfolio.buckets.reduce((sum, b) => sum + b.holdings.length, 0).toString(),
      sub: `Across ${portfolio.buckets.length} horizons`,
      change: null,
      changeLabel: "",
      icon: Activity,
      color: "purple",
    },
  ];

  const colorMap: Record<string, string> = {
    indigo: "text-indigo-400 bg-indigo-400/10",
    emerald: "text-emerald-400 bg-emerald-400/10",
    amber: "text-amber-400 bg-amber-400/10",
    red: "text-red-400 bg-red-400/10",
    purple: "text-purple-400 bg-purple-400/10",
  };

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const iconClass = colorMap[stat.color];
        return (
          <Card key={stat.label} className="relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div className="min-w-0">
                <p className="truncate text-[11px] text-slate-500">{stat.label}</p>
                <p className="mt-1 text-xl font-bold text-white leading-none">{stat.value}</p>
                <p className="mt-1 text-[11px] text-slate-600">{stat.sub}</p>
              </div>
              <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${iconClass}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            {stat.change !== null && (
              <div className="mt-2">
                <StatBadge value={stat.change} />
                <span className="ml-1 text-[10px] text-slate-600">{stat.changeLabel}</span>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
