"use client";

import { Users, TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { formatCurrency, formatDate, getInstitutionalActionColor } from "@/lib/utils";
import { cn } from "@/lib/utils";

const actionLabel: Record<string, string> = {
  buy: "Bought",
  sell: "Sold",
  increase: "Increased",
  decrease: "Decreased",
  "new-position": "New Position",
  exit: "Exited",
};

export function InstitutionalTracker() {
  const { institutionalActivity } = useAppStore();

  return (
    <Card>
      <CardHeader
        title="Institutional Activity"
        subtitle="13F & whale tracking"
        icon={<Users className="h-4 w-4" />}
      />
      <div className="space-y-2.5">
        {institutionalActivity.map((act) => {
          const isPositive = ["buy", "increase", "new-position"].includes(act.action);
          return (
            <div
              key={act.id}
              className="flex items-center gap-3 rounded-lg border border-[#2a3147] bg-[#0f1117] px-3 py-2.5"
            >
              {/* Action icon */}
              <div
                className={cn(
                  "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg",
                  isPositive ? "bg-emerald-400/10" : "bg-red-400/10"
                )}
              >
                {isPositive ? (
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-red-400" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-200">{act.fund}</span>
                  <span className={cn("text-[10px]", getInstitutionalActionColor(act.action))}>
                    {actionLabel[act.action]}
                  </span>
                  <span className="font-mono text-xs font-bold text-white">{act.ticker}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-600">
                  <span>{act.manager}</span>
                  <span>·</span>
                  <span>{formatCurrency(Math.abs(act.valueChanged), true)}</span>
                  <span>·</span>
                  <span>{act.percentPortfolio}% of fund</span>
                  <span className="ml-auto">{formatDate(act.filingDate, true)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
