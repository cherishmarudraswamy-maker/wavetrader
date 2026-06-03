'use client'

import { usePortfolioStore } from '@/store/portfolioStore'
import HoldingsTable from '@/components/portfolio/HoldingsTable'
import AllocationChart from '@/components/portfolio/AllocationChart'
import { formatCurrency, formatPercent, getPnlBadgeClass, cn } from '@/lib/utils'
import Link from 'next/link'
import { Upload, Briefcase } from 'lucide-react'
import { useState, useCallback } from 'react'
import { marketApi } from '@/lib/api'
import type { Holding } from '@/types/portfolio'
import dynamic from 'next/dynamic'

const TVChart = dynamic(() => import('@/components/charts/TVChart'), { ssr: false })
type OHLCVBar = { time: number; open: number; high: number; low: number; close: number; volume: number }

export default function PortfolioPage() {
  const { currentPortfolio } = usePortfolioStore()
  const [selectedHolding, setSelectedHolding] = useState<Holding | null>(null)
  const [chartCandles, setChartCandles] = useState<OHLCVBar[]>([])
  const [chartPeriod, setChartPeriod] = useState('1y')
  const [chartLoading, setChartLoading] = useState(false)

  const handleRowClick = useCallback(async (holding: Holding) => {
    setSelectedHolding(holding)
    setChartLoading(true)
    try {
      const data = await marketApi.getChartData(holding.symbol, chartPeriod, '1d')
      setChartCandles(data.candles)
    } catch {
      setChartCandles([])
    } finally {
      setChartLoading(false)
    }
  }, [chartPeriod])

  async function changePeriod(p: string) {
    setChartPeriod(p)
    if (!selectedHolding) return
    setChartLoading(true)
    try {
      const data = await marketApi.getChartData(selectedHolding.symbol, p, '1d')
      setChartCandles(data.candles)
    } catch {
      setChartCandles([])
    } finally {
      setChartLoading(false)
    }
  }

  if (!currentPortfolio) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <Briefcase className="w-12 h-12 text-text-muted" />
        <p className="text-text-secondary">No portfolio loaded</p>
        <Link href="/upload" className="btn-primary">
          <Upload className="w-4 h-4" /> Upload CSV
        </Link>
      </div>
    )
  }

  const top5Weight = [...currentPortfolio.holdings]
    .sort((a, b) => b.portfolioWeight - a.portfolioWeight)
    .slice(0, 5)
    .reduce((s, h) => s + h.portfolioWeight, 0)

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Summary bar */}
      <div className="card">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Market Value', value: formatCurrency(currentPortfolio.totalValue), highlight: true },
            {
              label: 'Cost Basis',
              value: formatCurrency(currentPortfolio.totalCostBasis),
            },
            {
              label: 'Unrealized P&L',
              value: formatCurrency(currentPortfolio.totalUnrealizedPnl),
              badge: formatPercent(currentPortfolio.totalUnrealizedPnlPct),
              badgeValue: currentPortfolio.totalUnrealizedPnlPct,
            },
            { label: 'Cash', value: formatCurrency(currentPortfolio.cashBalance) },
            { label: 'Positions', value: String(currentPortfolio.holdings.length) },
            {
              label: 'Top 5 Concentration',
              value: `${top5Weight.toFixed(1)}%`,
              sub: top5Weight > 50 ? 'High concentration' : 'Diversified',
            },
          ].map(({ label, value, badge, badgeValue, highlight, sub }) => (
            <div key={label}>
              <div className="text-[10px] text-text-muted uppercase tracking-wider">{label}</div>
              <div className={cn('text-sm font-numeric font-semibold mt-0.5', highlight ? 'text-text-primary' : 'text-text-secondary')}>
                {value}
              </div>
              {badge && badgeValue !== undefined && (
                <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-numeric mt-1 inline-block', getPnlBadgeClass(badgeValue))}>
                  {badge}
                </span>
              )}
              {sub && <div className="text-[10px] text-text-muted mt-0.5">{sub}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Allocation + table */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="card lg:col-span-1 h-72">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Allocation</div>
          <AllocationChart holdings={currentPortfolio.holdings} />
        </div>
        <div className="lg:col-span-3">
          <HoldingsTable
            holdings={currentPortfolio.holdings}
            onRowClick={handleRowClick}
          />
        </div>
      </div>

      {/* TradingView chart for selected holding */}
      {selectedHolding && (
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-white font-semibold">{selectedHolding.symbol}</span>
              <span className="text-slate-400 text-sm ml-2">{selectedHolding.name}</span>
            </div>
            <div className="flex items-center gap-2">
              {['3mo', '6mo', '1y', '2y', '5y'].map((p) => (
                <button
                  key={p}
                  onClick={() => changePeriod(p)}
                  className={cn(
                    'px-2 py-1 rounded text-xs font-mono transition-colors',
                    chartPeriod === p
                      ? 'bg-cyan-500 text-black font-bold'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  )}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setSelectedHolding(null)}
                className="text-slate-500 hover:text-slate-300 text-xs ml-2"
              >
                ✕
              </button>
            </div>
          </div>
          {chartLoading ? (
            <div className="h-[400px] flex items-center justify-center text-slate-400 text-sm">
              Loading chart…
            </div>
          ) : (
            <TVChart symbol={selectedHolding.symbol} candles={chartCandles} height={400} />
          )}
        </div>
      )}
    </div>
  )
}

