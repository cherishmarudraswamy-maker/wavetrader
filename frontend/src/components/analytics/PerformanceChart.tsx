'use client'

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { formatDateShort, formatPercent } from '@/lib/utils'
import type { PerformancePoint } from '@/types/analytics'
import { useState } from 'react'

interface PerformanceChartProps {
  data: PerformancePoint[]
  isLoading?: boolean
}

type ViewMode = 'normalized' | 'return'

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { name: string; value: number; color: string }[]
  label?: string
}) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-terminal-elevated border border-terminal-border rounded-lg p-3 shadow-xl text-xs space-y-1 min-w-[160px]">
      <div className="text-text-muted mb-1.5">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex justify-between gap-4">
          <span style={{ color: p.color }}>{p.name}</span>
          <span className="font-numeric" style={{ color: p.color }}>
            {p.value > 0 ? '+' : ''}{p.value.toFixed(2)}%
          </span>
        </div>
      ))}
    </div>
  )
}

export default function PerformanceChart({ data, isLoading }: PerformanceChartProps) {
  const [mode, setMode] = useState<ViewMode>('normalized')

  if (isLoading) {
    return (
      <div className="card">
        <div className="h-5 w-48 bg-terminal-hover rounded animate-pulse mb-4" />
        <div className="h-52 bg-terminal-hover rounded animate-pulse" />
      </div>
    )
  }

  if (!data.length) {
    return (
      <div className="card flex items-center justify-center py-16">
        <p className="text-sm text-text-muted">
          Upload multiple weeks of data to see performance history
        </p>
      </div>
    )
  }

  const chartData = data.map((d) => ({
    date: formatDateShort(d.date),
    Portfolio: mode === 'normalized' ? d.portfolioNormalized - 100 : d.portfolioReturn,
    SPY: mode === 'normalized' ? d.spyNormalized - 100 : d.spyReturn,
    QQQ: mode === 'normalized' ? d.qqqNormalized - 100 : d.qqqReturn,
  }))

  const latestPortfolio = chartData[chartData.length - 1]?.Portfolio ?? 0
  const latestSpy = chartData[chartData.length - 1]?.SPY ?? 0
  const latestQqq = chartData[chartData.length - 1]?.QQQ ?? 0

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-sm font-semibold text-text-primary">Performance History</div>
          <div className="text-[10px] text-text-muted mt-0.5">Normalized to 100 at first upload</div>
        </div>
        <div className="flex items-center gap-3">
          {/* Legend */}
          <div className="hidden md:flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#00b4d8]" />
              <span className="text-terminal-cyan font-numeric">
                Portfolio {latestPortfolio >= 0 ? '+' : ''}{latestPortfolio.toFixed(1)}%
              </span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#ffab00]" />
              <span className="text-terminal-amber font-numeric">
                SPY {latestSpy >= 0 ? '+' : ''}{latestSpy.toFixed(1)}%
              </span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#7c4dff]" />
              <span className="text-terminal-purple font-numeric">
                QQQ {latestQqq >= 0 ? '+' : ''}{latestQqq.toFixed(1)}%
              </span>
            </span>
          </div>
          {/* Mode toggle */}
          <div className="flex gap-1">
            {(['normalized', 'return'] as ViewMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded text-[10px] font-medium transition-colors ${
                  mode === m
                    ? 'bg-terminal-cyan/10 text-terminal-cyan border border-terminal-cyan/20'
                    : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                {m === 'normalized' ? 'Cumulative' : 'Weekly %'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gradPortfolio" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00b4d8" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#00b4d8" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradSpy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ffab00" stopOpacity={0.08} />
              <stop offset="95%" stopColor="#ffab00" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradQqq" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7c4dff" stopOpacity={0.08} />
              <stop offset="95%" stopColor="#7c4dff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
          <XAxis
            dataKey="date"
            tick={{ fill: '#484f58', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#484f58', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v > 0 ? '+' : ''}${v.toFixed(0)}%`}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="#1e2d3d" strokeDasharray="4 4" />
          <Area
            type="monotone"
            dataKey="SPY"
            stroke="#ffab00"
            strokeWidth={1.5}
            fill="url(#gradSpy)"
            dot={false}
            strokeDasharray="4 4"
          />
          <Area
            type="monotone"
            dataKey="QQQ"
            stroke="#7c4dff"
            strokeWidth={1.5}
            fill="url(#gradQqq)"
            dot={false}
            strokeDasharray="4 4"
          />
          <Area
            type="monotone"
            dataKey="Portfolio"
            stroke="#00b4d8"
            strokeWidth={2}
            fill="url(#gradPortfolio)"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
