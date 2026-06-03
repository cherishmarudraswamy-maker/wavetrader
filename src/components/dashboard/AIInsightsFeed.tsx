"use client";

import { Brain, ArrowRight, X } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/store/appStore";
import { getRecommendationColor, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const typeLabel: Record<string, string> = {
  buy: "BUY",
  sell: "SELL",
  trim: "TRIM",
  hold: "HOLD",
  rebalance: "REBALANCE",
  alert: "ALERT",
  opportunity: "OPPORTUNITY",
};

export function AIInsightsFeed() {
  const { recommendations, dismissRecommendation } = useAppStore();
  const active = recommendations.filter((r) => !r.dismissed);

  return (
    <Card>
      <CardHeader
        title="AI Copilot Insights"
        subtitle={`${active.length} active recommendations`}
        icon={<Brain className="h-4 w-4" />}
        action={
          <button className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300">
            View all <ArrowRight className="h-3 w-3" />
          </button>
        }
      />
      <div className="space-y-3">
        {active.slice(0, 4).map((rec) => (
          <div
            key={rec.id}
            className="group relative rounded-lg border border-[#2a3147] bg-[#0f1117] p-3 transition-all hover:border-indigo-500/20"
          >
            {/* Dismiss */}
            <button
              onClick={() => dismissRecommendation(rec.id)}
              className="absolute right-2 top-2 hidden h-5 w-5 items-center justify-center rounded text-slate-600 hover:text-slate-400 group-hover:flex"
            >
              <X className="h-3 w-3" />
            </button>

            {/* Header row */}
            <div className="flex items-start gap-2 pr-4">
              <Badge className={cn("flex-shrink-0", getRecommendationColor(rec.type))}>
                {typeLabel[rec.type] ?? rec.type.toUpperCase()}
              </Badge>
              {rec.ticker && (
                <span className="text-xs font-bold text-white">{rec.ticker}</span>
              )}
              {rec.priority === "high" && (
                <Badge variant="danger" className="flex-shrink-0">URGENT</Badge>
              )}
            </div>

            <p className="mt-1.5 text-xs font-medium text-slate-300">{rec.title}</p>
            <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{rec.reasoning}</p>

            {/* Signals */}
            <div className="mt-2 flex flex-wrap gap-1">
              {rec.signals.slice(0, 2).map((sig, i) => (
                <span
                  key={i}
                  className="rounded-md bg-[#1e2433] px-1.5 py-0.5 text-[10px] text-slate-500"
                >
                  {sig}
                </span>
              ))}
            </div>

            {/* Footer */}
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-3 text-[10px]">
                {rec.upside !== undefined && (
                  <span className="text-emerald-400">↑ {rec.upside}% upside</span>
                )}
                {rec.downside !== undefined && (
                  <span className="text-red-400">↓ {Math.abs(rec.downside)}% risk</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {/* Confidence bar */}
                <div className="flex items-center gap-1">
                  <div className="h-1 w-16 overflow-hidden rounded-full bg-[#2a3147]">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${rec.confidence}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-600">{rec.confidence}%</span>
                </div>
                <span className="text-[10px] text-slate-600">{formatDate(rec.generatedAt, true)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
