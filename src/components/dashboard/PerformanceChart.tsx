"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { BarChart2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { MOCK_PERFORMANCE } from "@/lib/mockData";
import { useState } from "react";

const RANGES = ["1M", "3M", "6M", "YTD", "1Y", "ALL"] as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[#2a3147] bg-[#161b27] p-3 shadow-xl text-xs">
      <p className="mb-2 font-medium text-slate-400">{label}</p>
      {payload.map((entry: { name: string; value: number; color: string }) => (
        <div key={entry.name} className="flex items-center justify-between gap-6">
          <span style={{ color: entry.color }}>{entry.name}</span>
          <span className="font-semibold text-white">{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  );
};

export function PerformanceChart() {
  const [range, setRange] = useState<(typeof RANGES)[number]>("YTD");

  const sliced = (() => {
    const data = MOCK_PERFORMANCE;
    const len = data.length;
    if (range === "1M") return data.slice(len - 4);
    if (range === "3M") return data.slice(len - 13);
    if (range === "6M") return data.slice(len - 26);
    if (range === "YTD") return data.slice(len - 26);
    if (range === "1Y") return data;
    return data;
  })();

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader
        title="Portfolio Performance"
        subtitle="vs S&P 500 and NASDAQ"
        icon={<BarChart2 className="h-4 w-4" />}
        action={
          <div className="flex gap-1 rounded-lg bg-[#0f1117] p-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded-md px-2 py-1 text-[10px] font-medium transition-all ${
                  range === r
                    ? "bg-indigo-600 text-white"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        }
      />
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={sliced} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="sp500Grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="nasdaqGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2433" />
          <XAxis
            dataKey="date"
            tick={{ fill: "#475569", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => {
              const d = new Date(v);
              return `${d.toLocaleString("default", { month: "short" })} ${d.getDate()}`;
            }}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fill: "#475569", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`}
            width={50}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: 11, color: "#94a3b8", paddingTop: 8 }}
          />
          <Area
            type="monotone"
            dataKey="portfolio"
            name="Portfolio"
            stroke="#6366f1"
            strokeWidth={2}
            fill="url(#portfolioGrad)"
            dot={false}
          />
          <Area
            type="monotone"
            dataKey="sp500"
            name="S&P 500"
            stroke="#10b981"
            strokeWidth={1.5}
            strokeDasharray="4 2"
            fill="url(#sp500Grad)"
            dot={false}
          />
          <Area
            type="monotone"
            dataKey="nasdaq"
            name="NASDAQ"
            stroke="#3b82f6"
            strokeWidth={1.5}
            strokeDasharray="4 2"
            fill="url(#nasdaqGrad)"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}
