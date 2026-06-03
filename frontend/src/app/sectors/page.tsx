'use client'

import { useEffect, useState } from 'react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { analyticsApi } from '@/lib/api'
import type { SectorAllocation } from '@/types/analytics'
import { formatCurrency, SP500_SECTOR_WEIGHTS, cn } from '@/lib/utils'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts'
import { PieChart, Upload } from 'lucide-react'
import Link from 'next/link'

export default function SectorsPage() {
  const { currentPortfolio, uploadVersion } = usePortfolioStore()
  const [sectors, setSectors] = useState<SectorAllocation[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!currentPortfolio) return
    setLoading(true)
    analyticsApi
      .getSectorAllocation()
      .then(setSectors)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [uploadVersion, currentPortfolio?.id])

  if (!currentPortfolio) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <PieChart className="w-12 h-12 text-text-muted" />
        <p className="text-text-secondary">Upload a portfolio to see sector analysis</p>
        <Link href="/upload" className="btn-primary">
          <Upload className="w-4 h-4" /> Upload CSV
        </Link>
      </div>
    )
  }

  // Overweight/underweight vs S&P 500
  const deviationData = sectors.map((s) => ({
    sector: s.sector.length > 14 ? s.sector.slice(0, 14) + '…' : s.sector,
    fullSector: s.sector,
    portfolioWeight: s.weight,
    sp500Weight: s.sp500Weight || SP500_SECTOR_WEIGHTS[s.sector] || 0,
    deviation: s.deviation,
    color: s.color,
  }))

  const overweightSectors = deviationData
    .filter((d) => d.deviation > 2)
    .sort((a, b) => b.deviation - a.deviation)
  const underweightSectors = deviationData
    .filter((d) => d.deviation < -2)
    .sort((a, b) => a.deviation - b.deviation)

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Sector Analysis</h1>
        <p className="text-xs text-text-muted mt-0.5">
          Portfolio exposure vs S&amp;P 500 benchmark weights
        </p>
      </div>

      {/* Sector cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {sectors.slice(0, 8).map((s) => (
          <div
            key={s.sector}
            className="card border"
            style={{ borderColor: s.color + '30', background: s.color + '08' }}
          >
            <div className="text-xs font-semibold mb-1" style={{ color: s.color }}>
              {s.sector}
            </div>
            <div className="text-lg font-numeric font-bold text-text-primary">
              {s.weight.toFixed(1)}%
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[10px] text-text-muted">vs SPY:</span>
              <span
                className={cn(
                  'text-[10px] font-numeric font-medium',
                  s.deviation > 0 ? 'text-terminal-amber' : 'text-terminal-cyan'
                )}
              >
                {s.deviation > 0 ? '+' : ''}
                {s.deviation.toFixed(1)}%
              </span>
            </div>
            <div className="text-[10px] text-text-muted mt-1">
              {s.holdingCount} position{s.holdingCount !== 1 ? 's' : ''} · {formatCurrency(s.marketValue, 0)}
            </div>
          </div>
        ))}
      </div>

      {/* Deviation bar chart */}
      <div className="card">
        <div className="text-sm font-semibold text-text-primary mb-1">
          Portfolio vs S&amp;P 500 Sector Weights
        </div>
        <div className="text-xs text-text-muted mb-4">
          Positive = overweight, Negative = underweight
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={deviationData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
            <XAxis
              dataKey="sector"
              tick={{ fill: '#8b949e', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#484f58', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v > 0 ? '+' : ''}${v.toFixed(0)}%`}
            />
            <Tooltip
              formatter={(v: number, name: string) => [
                `${v > 0 ? '+' : ''}${v.toFixed(1)}%`,
                name,
              ]}
              contentStyle={{
                background: '#0f1621',
                border: '1px solid #1e2d3d',
                borderRadius: 8,
                fontSize: 11,
              }}
            />
            <ReferenceLine y={0} stroke="#2d4a63" strokeWidth={1} />
            <Bar dataKey="deviation" radius={[4, 4, 0, 0]}>
              {deviationData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.deviation >= 0 ? '#ffab00' : '#00b4d8'}
                  fillOpacity={0.85}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Overweight / underweight tables */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {overweightSectors.length > 0 && (
          <div className="card border border-terminal-amber/20 bg-terminal-amber/5">
            <div className="text-xs font-semibold text-terminal-amber uppercase tracking-wider mb-3">
              Overweight vs S&amp;P 500
            </div>
            <div className="space-y-2">
              {overweightSectors.map((s) => (
                <div key={s.fullSector} className="flex items-center justify-between text-xs">
                  <span className="text-text-secondary">{s.fullSector}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-numeric text-text-muted">{s.portfolioWeight.toFixed(1)}%</span>
                    <span className="font-numeric text-terminal-amber font-medium">
                      +{s.deviation.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {underweightSectors.length > 0 && (
          <div className="card border border-terminal-cyan/20 bg-terminal-cyan/5">
            <div className="text-xs font-semibold text-terminal-cyan uppercase tracking-wider mb-3">
              Underweight vs S&amp;P 500
            </div>
            <div className="space-y-2">
              {underweightSectors.map((s) => (
                <div key={s.fullSector} className="flex items-center justify-between text-xs">
                  <span className="text-text-secondary">{s.fullSector}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-numeric text-text-muted">{s.portfolioWeight.toFixed(1)}%</span>
                    <span className="font-numeric text-terminal-cyan font-medium">
                      {s.deviation.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
