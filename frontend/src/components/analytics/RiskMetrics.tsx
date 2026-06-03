'use client'

import { formatPercent, formatNumber, cn } from '@/lib/utils'
import type { RiskMetrics } from '@/types/analytics'
import { Info } from 'lucide-react'

interface RiskMetricsProps {
  metrics: RiskMetrics | null
  isLoading?: boolean
}

interface MetricDef {
  key: keyof RiskMetrics
  label: string
  tooltip: string
  format: (v: number) => string
  good?: 'high' | 'low'
  thresholds?: { good: number; warn: number }
}

const METRICS: MetricDef[] = [
  {
    key: 'sharpeRatio',
    label: 'Sharpe Ratio',
    tooltip: 'Risk-adjusted return vs risk-free rate. >1 is good, >2 is excellent.',
    format: (v) => formatNumber(v, 2),
    good: 'high',
    thresholds: { good: 1, warn: 0.5 },
  },
  {
    key: 'sortinoRatio',
    label: 'Sortino Ratio',
    tooltip: 'Like Sharpe but only penalizes downside volatility. >1 is good.',
    format: (v) => formatNumber(v, 2),
    good: 'high',
    thresholds: { good: 1, warn: 0.5 },
  },
  {
    key: 'beta',
    label: 'Beta (vs SPY)',
    tooltip: 'Market sensitivity. 1 = moves with market. >1 = more volatile.',
    format: (v) => formatNumber(v, 2),
    thresholds: { good: 1.2, warn: 1.5 },
  },
  {
    key: 'alpha',
    label: 'Alpha (annualized)',
    tooltip: 'Excess return above market benchmark. Positive is good.',
    format: (v) => formatPercent(v * 100, 2),
    good: 'high',
    thresholds: { good: 0.02, warn: 0 },
  },
  {
    key: 'maxDrawdown',
    label: 'Max Drawdown',
    tooltip: 'Largest peak-to-trough decline. Lower magnitude is better.',
    format: (v) => formatPercent(v * 100, 2),
    good: 'low',
    thresholds: { good: -0.1, warn: -0.2 },
  },
  {
    key: 'annualizedVolatility',
    label: 'Ann. Volatility',
    tooltip: 'Annualized standard deviation of returns.',
    format: (v) => formatPercent(v * 100, 2),
    good: 'low',
    thresholds: { good: 0.15, warn: 0.25 },
  },
  {
    key: 'var95',
    label: 'VaR (95%)',
    tooltip: 'Maximum expected daily loss with 95% confidence.',
    format: (v) => formatPercent(v * 100, 2),
    good: 'low',
  },
  {
    key: 'calmarRatio',
    label: 'Calmar Ratio',
    tooltip: 'Annualized return ÷ max drawdown. Higher is better.',
    format: (v) => formatNumber(v, 2),
    good: 'high',
    thresholds: { good: 0.5, warn: 0.25 },
  },
  {
    key: 'informationRatio',
    label: 'Information Ratio',
    tooltip: 'Active return vs tracking error. >0.5 is good.',
    format: (v) => formatNumber(v, 2),
    good: 'high',
    thresholds: { good: 0.5, warn: 0 },
  },
  {
    key: 'totalReturn',
    label: 'Total Return',
    tooltip: 'Cumulative return since first upload.',
    format: (v) => formatPercent(v * 100, 2),
    good: 'high',
  },
  {
    key: 'annualizedReturn',
    label: 'Ann. Return',
    tooltip: 'Annualized return rate.',
    format: (v) => formatPercent(v * 100, 2),
    good: 'high',
  },
  {
    key: 'winRate',
    label: 'Win Rate',
    tooltip: 'Percentage of weeks with positive returns.',
    format: (v) => formatPercent(v * 100, 1),
    good: 'high',
    thresholds: { good: 0.55, warn: 0.45 },
  },
]

function getColor(metric: MetricDef, value: number): string {
  if (!metric.thresholds) return 'text-text-primary'
  const { good, warn } = metric.thresholds

  if (metric.good === 'high') {
    if (value >= good) return 'text-terminal-green'
    if (value >= warn) return 'text-terminal-amber'
    return 'text-terminal-red'
  }
  if (metric.good === 'low') {
    if (value <= good) return 'text-terminal-green'
    if (value <= warn) return 'text-terminal-amber'
    return 'text-terminal-red'
  }
  return 'text-text-primary'
}

const SkeletonRow = () => (
  <div className="flex items-center justify-between py-3 border-b border-terminal-border/50">
    <div className="h-3 w-32 bg-terminal-hover rounded animate-pulse" />
    <div className="h-3 w-16 bg-terminal-hover rounded animate-pulse" />
  </div>
)

export default function RiskMetricsPanel({ metrics, isLoading }: RiskMetricsProps) {
  if (isLoading) {
    return (
      <div className="card">
        <div className="text-sm font-semibold text-text-primary mb-4">Risk Metrics</div>
        {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
      </div>
    )
  }

  if (!metrics) {
    return (
      <div className="card flex items-center justify-center py-12">
        <p className="text-sm text-text-muted">
          Upload at least 2 weeks of data to compute risk metrics
        </p>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="text-sm font-semibold text-text-primary mb-4">Risk &amp; Performance Metrics</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-0">
        {METRICS.map((m) => {
          const raw = metrics[m.key]
          if (raw === null || raw === undefined) return null
          const value = raw as number
          const color = getColor(m, value)

          return (
            <div
              key={m.key}
              className="flex items-center justify-between py-2.5 border-b border-terminal-border/40 group"
            >
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-text-secondary">{m.label}</span>
                <div className="relative">
                  <Info className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity cursor-help" />
                  <div className="absolute bottom-full left-0 mb-1 w-48 p-2 bg-terminal-elevated border border-terminal-border rounded-lg text-[10px] text-text-secondary z-10 hidden group-hover:block shadow-xl">
                    {m.tooltip}
                  </div>
                </div>
              </div>
              <span className={cn('text-xs font-numeric font-semibold', color)}>
                {m.format(value)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
