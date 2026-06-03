"use client";

import { PortfolioSummaryBar } from "@/components/dashboard/PortfolioSummaryBar";
import { InvestmentBuckets } from "@/components/portfolio/InvestmentBuckets";
import { SectorAllocationChart } from "@/components/dashboard/SectorAllocationChart";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { formatCurrency, formatPercent, getChangeColor, cn } from "@/lib/utils";
import { ShieldCheck } from "lucide-react";

function RiskDistribution() {
  const { portfolio } = useAppStore();
  const riskBuckets = [
    { label: "Speculative", color: "#f59e0b", horizon: "short-term" },
    { label: "Aggressive", color: "#6366f1", horizon: "3-year" },
    { label: "Moderate Growth", color: "#8b5cf6", horizon: "6-year" },
    { label: "Conservative Growth", color: "#06b6d4", horizon: "10-year" },
  ];

  return (
    <Card>
      <CardHeader
        title="Risk Distribution"
        subtitle="By investment horizon"
        icon={<ShieldCheck className="h-4 w-4" />}
      />
      <div className="space-y-3">
        {riskBuckets.map((rb) => {
          const bucket = portfolio.buckets.find((b) => b.id === rb.horizon);
          if (!bucket) return null;
          return (
            <div key={rb.horizon}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-400">{rb.label}</span>
                <div className="flex gap-3">
                  <span className="text-slate-500">{bucket.allocation}%</span>
                  <span className={cn(getChangeColor(bucket.ytdReturn))}>
                    {formatPercent(bucket.ytdReturn)} YTD
                  </span>
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-[#2a3147]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${bucket.allocation}%`,
                    backgroundColor: rb.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default function PortfolioPage() {
  const { portfolio } = useAppStore();

  return (
    <div className="space-y-5 animate-fade-in">
      <PortfolioSummaryBar />

      {/* Portfolio metadata */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RiskDistribution />
        </div>
        <SectorAllocationChart />
      </div>

      {/* Investment buckets */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-400 uppercase tracking-wider">
          Investment Horizons
        </h2>
        <InvestmentBuckets />
      </div>
    </div>
  );
}
