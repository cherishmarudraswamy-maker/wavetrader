'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { formatCurrency, formatPercent, SECTOR_COLORS } from '@/lib/utils'
import type { Holding } from '@/types/portfolio'
import { useState } from 'react'

interface AllocationChartProps {
  holdings: Holding[]
  mode?: 'position' | 'sector'
}

interface ChartData {
  name: string
  value: number
  pct: number
  pnl: number
  pnlPct: number
  color: string
}

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: { payload: ChartData }[] }) => {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-terminal-elevated border border-terminal-border rounded-lg p-3 shadow-xl text-xs space-y-1">
      <div className="font-semibold text-text-primary">{d.name}</div>
      <div className="flex justify-between gap-4">
        <span className="text-text-muted">Value</span>
        <span className="font-numeric text-text-primary">{formatCurrency(d.value)}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-text-muted">Weight</span>
        <span className="font-numeric text-text-primary">{d.pct.toFixed(1)}%</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-text-muted">P&L</span>
        <span className={`font-numeric font-medium ${d.pnl >= 0 ? 'text-terminal-green' : 'text-terminal-red'}`}>
          {formatCurrency(d.pnl)} ({formatPercent(d.pnlPct)})
        </span>
      </div>
    </div>
  )
}

export default function AllocationChart({ holdings, mode = 'position' }: AllocationChartProps) {
  const [activeMode, setActiveMode] = useState(mode)

  const totalValue = holdings.reduce((s, h) => s + h.marketValue, 0)

  const positionData: ChartData[] = [...holdings]
    .sort((a, b) => b.marketValue - a.marketValue)
    .slice(0, 15)
    .map((h, i) => ({
      name: h.symbol,
      value: h.marketValue,
      pct: h.portfolioWeight,
      pnl: h.unrealizedPnl,
      pnlPct: h.unrealizedPnlPct,
      color: Object.values(SECTOR_COLORS)[i % Object.values(SECTOR_COLORS).length],
    }))

  const sectorMap: Record<string, { value: number; pnl: number; costBasis: number }> = {}
  holdings.forEach((h) => {
    const s = h.sector || 'Other'
    if (!sectorMap[s]) sectorMap[s] = { value: 0, pnl: 0, costBasis: 0 }
    sectorMap[s].value += h.marketValue
    sectorMap[s].pnl += h.unrealizedPnl
    sectorMap[s].costBasis += h.costBasis
  })

  const sectorData: ChartData[] = Object.entries(sectorMap)
    .sort((a, b) => b[1].value - a[1].value)
    .map(([sector, data]) => ({
      name: sector,
      value: data.value,
      pct: (data.value / totalValue) * 100,
      pnl: data.pnl,
      pnlPct: data.costBasis > 0 ? (data.pnl / data.costBasis) * 100 : 0,
      color: SECTOR_COLORS[sector] || SECTOR_COLORS.Other,
    }))

  const data = activeMode === 'position' ? positionData : sectorData

  return (
    <div className="flex flex-col h-full">
      {/* Mode toggle */}
      <div className="flex items-center gap-2 mb-4">
        {(['position', 'sector'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setActiveMode(m)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
              activeMode === m
                ? 'bg-terminal-cyan/10 text-terminal-cyan border border-terminal-cyan/20'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            {m === 'position' ? 'By Position' : 'By Sector'}
          </button>
        ))}
      </div>

      <div className="flex gap-6 flex-1 min-h-0">
        {/* Pie chart */}
        <div className="w-48 shrink-0">
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend list */}
        <div className="flex-1 overflow-y-auto space-y-1.5 min-w-0">
          {data.map((d) => (
            <div key={d.name} className="flex items-center gap-2 text-xs">
              <div
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: d.color }}
              />
              <span className="text-text-secondary truncate flex-1">{d.name}</span>
              <span className="font-numeric text-text-muted shrink-0">{d.pct.toFixed(1)}%</span>
              <span
                className={`font-numeric text-xs shrink-0 ${d.pnl >= 0 ? 'text-terminal-green' : 'text-terminal-red'}`}
              >
                {d.pnl >= 0 ? '+' : ''}{formatPercent(d.pnlPct, 1)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
