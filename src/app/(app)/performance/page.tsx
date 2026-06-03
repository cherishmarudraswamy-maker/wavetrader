"use client";

import { PerformanceChart } from "@/components/dashboard/PerformanceChart";
import { Card, CardHeader } from "@/components/ui/Card";
import { useAppStore } from "@/store/appStore";
import { formatCurrency, formatPercent, getChangeColor, cn } from "@/lib/utils";
import { BarChart3, Trophy } from "lucide-react";

function BenchmarkTable() {
  const { portfolio } = useAppStore();
  const benchmarks = [
    { name: "Your Portfolio", ytd: portfolio.ytdReturn, color: "#6366f1", highlight: true },
    { name: "S&P 500", ytd: 24.1, color: "#10b981", highlight: false },
    { name: "NASDAQ 100", ytd: 29.3, color: "#3b82f6", highlight: false },
    { name: "Berkshire Hathaway", ytd: 12.4, color: "#8b5cf6", highlight: false },
    { name: "ARK Innovation", ytd: 34.2, color: "#f59e0b", highlight: false },
  ];

  const best = Math.max(...benchmarks.map((b) => b.ytd));

  return (
    <Card>
      <CardHeader
        title="Benchmark Comparison"
        subtitle="YTD performance"
        icon={<Trophy className="h-4 w-4" />}
      />
      <div className="space-y-3">
        {benchmarks.map((b) => (
          <div key={b.name}>
            <div className="mb-1 flex justify-between text-xs">
              <span className={cn("font-medium", b.highlight ? "text-white" : "text-slate-400")}>
                {b.name}
              </span>
              <span className={cn("font-semibold", getChangeColor(b.ytd))}>
                {formatPercent(b.ytd)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#2a3147]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${(b.ytd / best) * 100}%`,
                  backgroundColor: b.color,
                  opacity: b.highlight ? 1 : 0.7,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function BucketPerformance() {
  const { portfolio } = useAppStore();
  return (
    <Card>
      <CardHeader
        title="Horizon Performance"
        subtitle="By investment bucket"
        icon={<BarChart3 className="h-4 w-4" />}
      />
      <div className="space-y-3">
        {portfolio.buckets.map((bucket) => (
          <div key={bucket.id} className="rounded-lg border border-[#2a3147] bg-[#0f1117] p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: bucket.color }} />
                <span className="text-xs font-semibold text-slate-200">{bucket.label} Horizon</span>
              </div>
              <div className="flex gap-4 text-xs">
                <span>
                  <span className="text-slate-600">YTD: </span>
                  <span className={cn("font-semibold", getChangeColor(bucket.ytdReturn))}>
                    {formatPercent(bucket.ytdReturn)}
                  </span>
                </span>
                <span>
                  <span className="text-slate-600">Expected: </span>
                  <span className="font-semibold text-indigo-400">{bucket.expectedReturn}% p.a.</span>
                </span>
              </div>
            </div>
            <div className="text-xs text-slate-600">
              Value: <span className="text-slate-400">{formatCurrency(bucket.totalValue)}</span>
              {" · "}Benchmark: <span className="text-slate-400">{bucket.benchmarkReturn}% p.a.</span>
              {" · "}Alpha: <span className={cn(getChangeColor(bucket.ytdReturn - bucket.benchmarkReturn))}>
                {formatPercent(bucket.ytdReturn - bucket.benchmarkReturn)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function PerformancePage() {
  return (
    <div className="space-y-5 animate-fade-in">
      <PerformanceChart />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BenchmarkTable />
        <BucketPerformance />
      </div>
    </div>
  );
}
