"use client";

import { Card, CardHeader } from "@/components/ui/Card";
import { Badge, StatBadge } from "@/components/ui/Badge";
import { useAppStore } from "@/store/appStore";
import { formatCurrency, getConvictionColor, cn } from "@/lib/utils";
import { Eye, Plus, Trash2, Target, TrendingUp } from "lucide-react";

export default function WatchlistPage() {
  const { watchlist, removeFromWatchlist } = useAppStore();

  const horizonColor: Record<string, string> = {
    "short-term": "bg-amber-400/10 text-amber-400 border-amber-400/20",
    "3-year": "bg-indigo-400/10 text-indigo-400 border-indigo-400/20",
    "6-year": "bg-purple-400/10 text-purple-400 border-purple-400/20",
    "10-year": "bg-cyan-400/10 text-cyan-400 border-cyan-400/20",
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">Watchlist</h2>
          <p className="text-xs text-slate-500">{watchlist.length} companies tracked</p>
        </div>
        <button className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors">
          <Plus className="h-3.5 w-3.5" />
          Add to Watchlist
        </button>
      </div>

      <Card>
        <CardHeader
          title="Tracked Companies"
          subtitle="Potential additions to portfolio"
          icon={<Eye className="h-4 w-4" />}
        />
        <div className="space-y-2">
          {watchlist.map((item) => (
            <div
              key={item.id}
              className="group rounded-xl border border-[#2a3147] bg-[#0f1117] p-4 transition-all hover:border-indigo-500/20"
            >
              <div className="flex items-start gap-4">
                {/* Ticker + price */}
                <div className="flex-shrink-0 w-20">
                  <p className="font-mono text-base font-bold text-white">{item.ticker}</p>
                  <p className="text-lg font-semibold text-slate-200">${item.currentPrice.toFixed(2)}</p>
                  <StatBadge value={item.priceChangePct} />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-200">{item.name}</span>
                    <Badge className={getConvictionColor(item.conviction)}>{item.conviction}</Badge>
                    <Badge className={cn(horizonColor[item.targetHorizon])}>
                      {item.targetHorizon}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{item.sector}</p>

                  {/* Notes */}
                  {item.notes && (
                    <p className="mt-2 text-xs text-slate-500">{item.notes}</p>
                  )}

                  {/* Catalysts */}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {item.catalysts.map((cat, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-[#1e2433] px-1.5 py-0.5 text-[10px] text-slate-500"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Target & metrics */}
                <div className="flex-shrink-0 text-right space-y-1">
                  {item.targetPrice && (
                    <div>
                      <p className="text-[10px] text-slate-600">Target</p>
                      <div className="flex items-center gap-1 text-emerald-400">
                        <Target className="h-3 w-3" />
                        <span className="text-sm font-semibold">${item.targetPrice}</span>
                      </div>
                      <p className="text-[10px] text-emerald-600">
                        +{(((item.targetPrice - item.currentPrice) / item.currentPrice) * 100).toFixed(0)}% upside
                      </p>
                    </div>
                  )}
                  {item.revenueGrowthYoy && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <TrendingUp className="h-3 w-3" />
                      Rev Growth: <span className="text-emerald-400 font-medium">{item.revenueGrowthYoy}%</span>
                    </div>
                  )}
                  {item.marketCap && (
                    <p className="text-[10px] text-slate-600">
                      MCap: {formatCurrency(item.marketCap, true)}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex-shrink-0 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="rounded-lg bg-indigo-600 px-2 py-1 text-[10px] text-white hover:bg-indigo-700">
                    Add Position
                  </button>
                  <button
                    onClick={() => removeFromWatchlist(item.id)}
                    className="flex items-center justify-center rounded-lg border border-red-500/20 px-2 py-1 text-[10px] text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
