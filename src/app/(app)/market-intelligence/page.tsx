"use client";

import { NewsFeed } from "@/components/dashboard/NewsFeed";
import { InstitutionalTracker } from "@/components/dashboard/InstitutionalTracker";
import { MacroIndicators } from "@/components/dashboard/MacroIndicators";
import { EarningsCalendar } from "@/components/dashboard/EarningsCalendar";
import { Card, CardHeader } from "@/components/ui/Card";
import { HEDGE_FUNDS } from "@/lib/mockData";
import { formatCurrency } from "@/lib/utils";
import { Building2, TrendingUp } from "lucide-react";

function HedgeFundTracker() {
  return (
    <Card>
      <CardHeader
        title="Hedge Fund Tracker"
        subtitle="Top institutional investors"
        icon={<Building2 className="h-4 w-4" />}
      />
      <div className="space-y-2">
        {HEDGE_FUNDS.map((fund) => (
          <div
            key={fund.id}
            className="flex items-center gap-3 rounded-lg border border-[#2a3147] bg-[#0f1117] px-3 py-2.5"
          >
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-xs font-bold text-indigo-400">
              {fund.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-200">{fund.name}</span>
                <span className="text-[10px] text-slate-600">— {fund.manager}</span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-600">
                <span>AUM: {formatCurrency(fund.aum * 1e9, true)}</span>
                <span>·</span>
                <span className="truncate">{fund.topHoldings.slice(0, 3).join(", ")}</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="flex items-center gap-1 text-emerald-400 text-xs font-semibold">
                <TrendingUp className="h-3 w-3" />
                {fund.ytdReturn}%
              </div>
              <div className="text-[10px] text-slate-600">YTD</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function MarketIntelligencePage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <NewsFeed />
        </div>
        <div className="space-y-5">
          <MacroIndicators />
          <EarningsCalendar />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <InstitutionalTracker />
        <HedgeFundTracker />
      </div>
    </div>
  );
}
