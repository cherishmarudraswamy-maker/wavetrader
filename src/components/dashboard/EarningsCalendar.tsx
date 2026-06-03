"use client";

import { Calendar, AlertCircle } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAppStore } from "@/store/appStore";
import { formatCurrency, formatDate } from "@/lib/utils";

export function EarningsCalendar() {
  const { earnings } = useAppStore();
  const upcoming = [...earnings]
    .filter((e) => new Date(e.reportDate) >= new Date())
    .sort((a, b) => new Date(a.reportDate).getTime() - new Date(b.reportDate).getTime());

  return (
    <Card>
      <CardHeader
        title="Earnings Calendar"
        subtitle="Upcoming reports"
        icon={<Calendar className="h-4 w-4" />}
      />
      <div className="space-y-2">
        {upcoming.map((event) => {
          const daysUntil = Math.ceil(
            (new Date(event.reportDate).getTime() - Date.now()) / 86400000
          );
          return (
            <div
              key={event.id}
              className="flex items-center gap-3 rounded-lg border border-[#2a3147] bg-[#0f1117] px-3 py-2"
            >
              <div className="text-center min-w-[36px]">
                <div className="text-xs font-bold text-white">{daysUntil}d</div>
                <div className="text-[9px] text-slate-600">away</div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-white">{event.ticker}</span>
                  <span className="text-[11px] text-slate-400 truncate">{event.companyName}</span>
                  {event.isInPortfolio && (
                    <Badge variant="purple">In Portfolio</Badge>
                  )}
                </div>
                <div className="text-[10px] text-slate-600">
                  Est. EPS: <span className="text-slate-400">${event.estimatedEPS}</span>
                  {" · "}
                  Rev: <span className="text-slate-400">{formatCurrency(event.estimatedRevenue, true)}</span>
                </div>
              </div>

              {event.importance === "high" && (
                <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 text-amber-400" />
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
