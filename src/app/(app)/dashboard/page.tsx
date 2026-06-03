"use client";

import { PortfolioSummaryBar } from "@/components/dashboard/PortfolioSummaryBar";
import { PerformanceChart } from "@/components/dashboard/PerformanceChart";
import { SectorAllocationChart } from "@/components/dashboard/SectorAllocationChart";
import { AIInsightsFeed } from "@/components/dashboard/AIInsightsFeed";
import { NewsFeed } from "@/components/dashboard/NewsFeed";
import { InstitutionalTracker } from "@/components/dashboard/InstitutionalTracker";
import { MacroIndicators } from "@/components/dashboard/MacroIndicators";
import { EarningsCalendar } from "@/components/dashboard/EarningsCalendar";

export default function DashboardPage() {
  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top stats bar */}
      <PortfolioSummaryBar />

      {/* Main content grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Performance chart — spans 2 cols */}
        <div className="xl:col-span-2">
          <PerformanceChart />
        </div>

        {/* Sector allocation */}
        <SectorAllocationChart />
      </div>

      {/* Secondary row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
        {/* AI insights */}
        <AIInsightsFeed />

        {/* News feed */}
        <NewsFeed />

        {/* Institutional tracker */}
        <InstitutionalTracker />
      </div>

      {/* Third row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Macro indicators */}
        <MacroIndicators />

        {/* Earnings calendar */}
        <EarningsCalendar />
      </div>
    </div>
  );
}
