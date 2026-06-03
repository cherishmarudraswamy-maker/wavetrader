"use client";

import { Activity } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { formatPercent, cn } from "@/lib/utils";

export function MacroIndicators() {
  const { macroIndicators } = useAppStore();

  return (
    <Card>
      <CardHeader
        title="Macro Environment"
        subtitle="Key economic indicators"
        icon={<Activity className="h-4 w-4" />}
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {macroIndicators.map((ind) => {
          const positive = ind.impact === "bullish";
          const negative = ind.impact === "bearish";
          return (
            <div
              key={ind.id}
              className="rounded-lg bg-[#0f1117] border border-[#2a3147] p-2.5"
            >
              <p className="truncate text-[10px] text-slate-600">{ind.name}</p>
              <p className="mt-1 text-base font-bold text-white">
                {ind.value}{ind.unit}
              </p>
              <div className={cn(
                "mt-0.5 text-[10px] font-medium",
                positive ? "text-emerald-400" : negative ? "text-red-400" : "text-slate-500"
              )}>
                {ind.change > 0 ? "▲" : ind.change < 0 ? "▼" : "–"}{" "}
                {formatPercent(Math.abs(ind.changePct), false)}
              </div>
              <div className={cn(
                "mt-1 text-[9px] font-medium px-1 py-0.5 rounded w-fit",
                positive ? "bg-emerald-400/10 text-emerald-400" :
                negative ? "bg-red-400/10 text-red-400" :
                "bg-slate-400/10 text-slate-400"
              )}>
                {ind.impact}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
