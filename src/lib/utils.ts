import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  value: number,
  compact = false,
  decimals = 0
): string {
  if (compact) {
    if (Math.abs(value) >= 1e9)
      return `$${(value / 1e9).toFixed(1)}B`;
    if (Math.abs(value) >= 1e6)
      return `$${(value / 1e6).toFixed(1)}M`;
    if (Math.abs(value) >= 1e3)
      return `$${(value / 1e3).toFixed(1)}K`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(value: number, showSign = true): string {
  const sign = showSign && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatNumber(value: number, compact = false): string {
  if (compact) {
    if (Math.abs(value) >= 1e9)
      return `${(value / 1e9).toFixed(1)}B`;
    if (Math.abs(value) >= 1e6)
      return `${(value / 1e6).toFixed(1)}M`;
    if (Math.abs(value) >= 1e3)
      return `${(value / 1e3).toFixed(1)}K`;
  }
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatDate(isoString: string, relative = false): string {
  const date = new Date(isoString);
  if (relative) {
    const now = Date.now();
    const diff = now - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getChangeColor(value: number): string {
  if (value > 0) return "text-emerald-400";
  if (value < 0) return "text-red-400";
  return "text-slate-400";
}

export function getChangeBg(value: number): string {
  if (value > 0) return "bg-emerald-400/10 text-emerald-400";
  if (value < 0) return "bg-red-400/10 text-red-400";
  return "bg-slate-400/10 text-slate-400";
}

export function getConvictionColor(conviction: string): string {
  const map: Record<string, string> = {
    high: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
    medium: "bg-blue-400/10 text-blue-400 border-blue-400/20",
    low: "bg-slate-400/10 text-slate-400 border-slate-400/20",
    speculative: "bg-amber-400/10 text-amber-400 border-amber-400/20",
  };
  return map[conviction] ?? map.low;
}

export function getSentimentColor(sentiment: string): string {
  const map: Record<string, string> = {
    positive: "text-emerald-400",
    negative: "text-red-400",
    neutral: "text-slate-400",
  };
  return map[sentiment] ?? map.neutral;
}

export function getRecommendationColor(type: string): string {
  const map: Record<string, string> = {
    buy: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
    opportunity: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
    sell: "bg-red-400/10 text-red-400 border-red-400/20",
    trim: "bg-amber-400/10 text-amber-400 border-amber-400/20",
    rebalance: "bg-blue-400/10 text-blue-400 border-blue-400/20",
    hold: "bg-slate-400/10 text-slate-400 border-slate-400/20",
    alert: "bg-orange-400/10 text-orange-400 border-orange-400/20",
  };
  return map[type] ?? map.hold;
}

export function getInstitutionalActionColor(action: string): string {
  const positive = ["buy", "increase", "new-position"];
  const negative = ["sell", "decrease", "exit"];
  if (positive.includes(action)) return "text-emerald-400";
  if (negative.includes(action)) return "text-red-400";
  return "text-slate-400";
}
