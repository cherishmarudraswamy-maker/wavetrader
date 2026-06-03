"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { PieChart as PieIcon } from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { SECTOR_COLORS } from "@/lib/mockData";
import { formatCurrency } from "@/lib/utils";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-[#2a3147] bg-[#161b27] p-3 shadow-xl text-xs">
      <p className="font-semibold text-white">{d.sector}</p>
      <p className="text-slate-400">{formatCurrency(d.value)}</p>
      <p className="text-slate-500">{d.percentage.toFixed(1)}% of portfolio</p>
    </div>
  );
};

export function SectorAllocationChart() {
  const { portfolio } = useAppStore();

  // Aggregate holdings by sector
  const sectorMap: Record<string, number> = {};
  for (const bucket of portfolio.buckets) {
    for (const holding of bucket.holdings) {
      sectorMap[holding.sector] = (sectorMap[holding.sector] ?? 0) + holding.marketValue;
    }
  }

  const total = Object.values(sectorMap).reduce((a, b) => a + b, 0);
  const data = Object.entries(sectorMap)
    .map(([sector, value]) => ({
      sector,
      value,
      percentage: (value / total) * 100,
      color: SECTOR_COLORS[sector] ?? "#64748b",
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <Card>
      <CardHeader
        title="Sector Allocation"
        subtitle={`${data.length} sectors`}
        icon={<PieIcon className="h-4 w-4" />}
      />
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="sector"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={2}
          >
            {data.map((entry) => (
              <Cell key={entry.sector} fill={entry.color} stroke="transparent" />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      {/* Legend */}
      <div className="mt-2 space-y-1.5">
        {data.slice(0, 5).map((d) => (
          <div key={d.sector} className="flex items-center gap-2">
            <span
              className="h-2 w-2 flex-shrink-0 rounded-full"
              style={{ backgroundColor: d.color }}
            />
            <span className="flex-1 truncate text-xs text-slate-400">{d.sector}</span>
            <span className="text-xs font-medium text-slate-300">
              {d.percentage.toFixed(1)}%
            </span>
          </div>
        ))}
        {data.length > 5 && (
          <p className="text-[10px] text-slate-600">+{data.length - 5} more sectors</p>
        )}
      </div>
    </Card>
  );
}
