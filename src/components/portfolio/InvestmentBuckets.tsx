"use client";

import { formatCurrency, formatPercent, getChangeColor, getConvictionColor, cn } from "@/lib/utils";
import { useAppStore } from "@/store/appStore";
import { Badge, StatBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { ChevronDown, ChevronRight, Target } from "lucide-react";
import { useState } from "react";
import type { InvestmentBucket } from "@/lib/types";

function BucketHeader({ bucket, expanded, onToggle }: {
  bucket: InvestmentBucket;
  expanded: boolean;
  onToggle: () => void;
}) {
  const deviation = bucket.allocation - bucket.targetAllocation;
  return (
    <button
      onClick={onToggle}
      className="flex w-full items-center gap-3 rounded-xl border border-[#2a3147] bg-[#161b27] p-4 text-left transition-all hover:border-indigo-500/20"
    >
      {/* Color bar */}
      <div className="h-12 w-1 flex-shrink-0 rounded-full" style={{ backgroundColor: bucket.color }} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white">{bucket.label} Horizon</span>
          <Badge variant="info">{bucket.riskProfile}</Badge>
          {Math.abs(deviation) > 2 && (
            <Badge variant={deviation > 0 ? "warning" : "default"}>
              {deviation > 0 ? "Overweight" : "Underweight"}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 text-xs text-slate-500">{bucket.description}</p>
      </div>

      <div className="hidden sm:flex gap-6 text-right">
        <div>
          <p className="text-xs text-slate-500">Value</p>
          <p className="text-sm font-bold text-white">{formatCurrency(bucket.totalValue)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Allocation</p>
          <p className="text-sm font-semibold text-white">{bucket.allocation}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">YTD</p>
          <p className={cn("text-sm font-semibold", getChangeColor(bucket.ytdReturn))}>
            {formatPercent(bucket.ytdReturn)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Expected</p>
          <p className="text-sm font-semibold text-indigo-400">{bucket.expectedReturn}% p.a.</p>
        </div>
      </div>

      {expanded ? (
        <ChevronDown className="h-4 w-4 flex-shrink-0 text-slate-500" />
      ) : (
        <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-500" />
      )}
    </button>
  );
}

function HoldingRow({ holding }: { holding: ReturnType<typeof useAppStore.getState>["portfolio"]["buckets"][0]["holdings"][0] }) {
  const gainColor = getChangeColor(holding.unrealizedGainPct);
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-[#2a3147] last:border-0 hover:bg-[#1e2433] transition-colors">
      {/* Ticker */}
      <div className="w-16 flex-shrink-0">
        <span className="font-mono text-sm font-bold text-white">{holding.ticker}</span>
      </div>

      {/* Name + sector */}
      <div className="flex-1 min-w-0">
        <p className="truncate text-xs font-medium text-slate-300">{holding.name}</p>
        <p className="text-[10px] text-slate-600">{holding.sector}</p>
      </div>

      {/* Conviction */}
      <div className="hidden sm:block">
        <Badge className={getConvictionColor(holding.conviction)}>
          {holding.conviction}
        </Badge>
      </div>

      {/* Price */}
      <div className="hidden md:block text-right w-20">
        <p className="text-xs text-slate-500">Price</p>
        <p className="text-xs font-semibold text-white">${holding.currentPrice.toFixed(2)}</p>
      </div>

      {/* Market value */}
      <div className="text-right w-24">
        <p className="text-xs text-slate-500">Value</p>
        <p className="text-sm font-semibold text-white">{formatCurrency(holding.marketValue)}</p>
      </div>

      {/* Gain */}
      <div className="text-right w-28">
        <p className="text-xs text-slate-500">Gain</p>
        <p className={cn("text-sm font-semibold", gainColor)}>
          {holding.unrealizedGainPct > 0 ? "+" : ""}{formatCurrency(holding.unrealizedGain)}
        </p>
        <StatBadge value={holding.unrealizedGainPct} />
      </div>

      {/* Allocation */}
      <div className="hidden lg:block text-right w-16">
        <p className="text-[10px] text-slate-500">Weight</p>
        <div className="mt-1 h-1 w-full rounded-full bg-[#2a3147]">
          <div
            className="h-full rounded-full bg-indigo-500"
            style={{ width: `${Math.min(holding.allocation * 3, 100)}%` }}
          />
        </div>
        <p className="text-[10px] text-slate-400">{holding.allocation.toFixed(1)}%</p>
      </div>
    </div>
  );
}

export function InvestmentBuckets() {
  const { portfolio } = useAppStore();
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["short-term", "3-year"]));

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-3">
      {portfolio.buckets.map((bucket) => (
        <div key={bucket.id}>
          <BucketHeader
            bucket={bucket}
            expanded={expanded.has(bucket.id)}
            onToggle={() => toggle(bucket.id)}
          />
          {expanded.has(bucket.id) && (
            <div className="mt-1 rounded-xl border border-[#2a3147] bg-[#0f1117] overflow-hidden">
              {/* Bucket target bar */}
              <div className="flex items-center gap-3 px-4 py-2 border-b border-[#2a3147] bg-[#161b27]">
                <Target className="h-3 w-3 text-slate-600" />
                <span className="text-[10px] text-slate-600">
                  Target: {bucket.targetAllocation}% · Current: {bucket.allocation}% · Benchmark: {bucket.benchmarkReturn}% p.a.
                </span>
                <div className="ml-auto flex items-center gap-2">
                  <div className="h-1.5 w-24 rounded-full bg-[#2a3147]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min((bucket.allocation / bucket.targetAllocation) * 100, 100)}%`,
                        backgroundColor: bucket.color,
                      }}
                    />
                  </div>
                </div>
              </div>
              {bucket.holdings.map((h) => (
                <HoldingRow key={h.id} holding={h} />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
