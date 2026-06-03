'use client'

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { formatDateShort, formatPercent } from '@/lib/utils'
import type { DrawdownPoint } from '@/types/analytics'

interface DrawdownChartProps {
  data: DrawdownPoint[]
  isLoading?: boolean
}

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { value: number }[]
  label?: string
}) => {
  if (!active || !payload?.length) return null
  const dd = payload[0].value
  return (
    <div className="bg-terminal-elevated border border-terminal-border rounded-lg p-3 shadow-xl text-xs">
      <div className="text-text-muted mb-1">{label}</div>
      <div className="flex justify-between gap-4">
        <span className="text-text-secondary">Drawdown</span>
        <span className={`font-numeric font-medium ${dd < 0 ? 'text-terminal-red' : 'text-terminal-green'}`}>
          {formatPercent(dd, 2)}
        </span>
      </div>
    </div>
  )
}

export default function DrawdownChart({ data, isLoading }: DrawdownChartProps) {
  if (isLoading) {
    return (
      <div className="card">
        <div className="h-5 w-40 bg-terminal-hover rounded animate-pulse mb-4" />
        <div className="h-40 bg-terminal-hover rounded animate-pulse" />
      </div>
    )
  }

  if (!data.length) {
    return (
      <div className="card flex items-center justify-center py-12">
        <p className="text-sm text-text-muted">Insufficient data for drawdown analysis</p>
      </div>
    )
  }

  const maxDrawdown = Math.min(...data.map((d) => d.drawdown))
  const chartData = data.map((d) => ({
    date: formatDateShort(d.date),
    drawdown: d.drawdown * 100,
  }))

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-sm font-semibold text-text-primary">Drawdown Analysis</div>
          <div className="text-[10px] text-text-muted mt-0.5">Percentage decline from peak</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-text-muted">Max Drawdown</div>
          <div className="text-sm font-numeric font-semibold text-terminal-red">
            {formatPercent(maxDrawdown * 100, 2)}
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gradDrawdown" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ff1744" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ff1744" stopOpacity={0.05} />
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
            tickFormatter={(v) => `${v.toFixed(0)}%`}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="#1e2d3d" />
          <Area
            type="monotone"
            dataKey="drawdown"
            stroke="#ff1744"
            strokeWidth={1.5}
            fill="url(#gradDrawdown)"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
