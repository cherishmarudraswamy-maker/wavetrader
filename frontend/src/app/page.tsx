'use client'

import Link from 'next/link'
import { usePortfolioStore } from '@/store/portfolioStore'
import MetricCard from '@/components/dashboard/MetricCard'
import AIInsightsPanel from '@/components/dashboard/AIInsightsPanel'
import AllocationChart from '@/components/portfolio/AllocationChart'
import {
  formatCurrency,
  formatPercent,
  SECTOR_COLORS,
} from '@/lib/utils'
import {
  DollarSign,
  TrendingUp,
  Briefcase,
  Wallet,
  Upload,
  BarChart3,
  Target,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Flame,
  Eye,
  PlusCircle,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { useState, useCallback, useEffect } from 'react'
import { copilotApi } from '@/lib/api'
import type { WatchlistStock } from '@/types/analytics'

export default function DashboardPage() {
  const { currentPortfolio, snapshots, insights, setInsights, watchlist, watchlistDate, setWatchlist } = usePortfolioStore()
  const [watchlistLoading, setWatchlistLoading] = useState(false)

  const today = new Date().toISOString().slice(0, 10) // "YYYY-MM-DD"
  const isStale = watchlistDate !== today

  const loadWatchlist = useCallback(async () => {
    setWatchlistLoading(true)
    try {
      const data = await copilotApi.getWeeklyWatchlist()
      setWatchlist(data, new Date().toISOString().slice(0, 10))
    } finally {
      setWatchlistLoading(false)
    }
  }, [setWatchlist])

  // Auto-generate once per day on mount
  useEffect(() => {
    if (isStale && !watchlistLoading) {
      loadWatchlist()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!currentPortfolio) {
    return <EmptyState />
  }

  // Top movers
  const sortedByPnl = [...currentPortfolio.holdings].sort(
    (a, b) => b.unrealizedPnlPct - a.unrealizedPnlPct
  )
  const topGainers = sortedByPnl.slice(0, 5)
  const topLosers = sortedByPnl.slice(-5).reverse()

  // Sector data for bar chart
  const sectorMap: Record<string, number> = {}
  currentPortfolio.holdings.forEach((h) => {
    sectorMap[h.sector] = (sectorMap[h.sector] || 0) + h.portfolioWeight
  })
  const sectorData = Object.entries(sectorMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([sector, weight]) => ({
      sector: sector.length > 12 ? sector.slice(0, 12) + '…' : sector,
      fullSector: sector,
      weight: parseFloat(weight.toFixed(1)),
      color: SECTOR_COLORS[sector] || SECTOR_COLORS.Other,
    }))

  // Week-over-week (compare to previous snapshot if exists)
  const previousSnapshot = snapshots[1]
  const weekChange =
    previousSnapshot && currentPortfolio.totalValue > 0
      ? ((currentPortfolio.totalValue - previousSnapshot.totalValue) / previousSnapshot.totalValue) * 100
      : undefined

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Portfolio Value"
          value={formatCurrency(currentPortfolio.totalValue)}
          change={weekChange}
          changeLabel="vs last week"
          icon={DollarSign}
          accent="cyan"
        />
        <MetricCard
          label="Unrealized P&L"
          value={formatCurrency(currentPortfolio.totalUnrealizedPnl)}
          subValue={formatPercent(currentPortfolio.totalUnrealizedPnlPct)}
          icon={TrendingUp}
          accent={currentPortfolio.totalUnrealizedPnl >= 0 ? 'green' : 'red'}
        />
        <MetricCard
          label="Positions"
          value={String(currentPortfolio.holdings.length)}
          subValue={`${new Set(currentPortfolio.holdings.map((h) => h.sector)).size} sectors`}
          icon={Briefcase}
          accent="purple"
        />
        <MetricCard
          label="Cash Balance"
          value={formatCurrency(currentPortfolio.cashBalance)}
          subValue={`${((currentPortfolio.cashBalance / (currentPortfolio.totalValue + currentPortfolio.cashBalance)) * 100).toFixed(1)}% of account`}
          icon={Wallet}
          accent="amber"
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Allocation chart */}
        <div className="card lg:col-span-1 h-72">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
            Portfolio Allocation
          </div>
          <AllocationChart holdings={currentPortfolio.holdings} mode="sector" />
        </div>

        {/* Sector weight bar chart */}
        <div className="card lg:col-span-1">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
            Sector Exposure
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sectorData} layout="vertical" margin={{ left: 0, right: 20 }}>
              <XAxis type="number" tick={{ fill: '#484f58', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
              <YAxis type="category" dataKey="sector" tick={{ fill: '#8b949e', fontSize: 10 }} axisLine={false} tickLine={false} width={80} />
              <Tooltip
                formatter={(v: number) => [`${v.toFixed(1)}%`, 'Weight']}
                contentStyle={{ background: '#0f1621', border: '1px solid #1e2d3d', borderRadius: 8, fontSize: 11 }}
                labelStyle={{ color: '#8b949e' }}
              />
              <Bar dataKey="weight" radius={[0, 4, 4, 0]}>
                {sectorData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* AI Insights */}
        <div className="card lg:col-span-1 h-72">
          <AIInsightsPanel insights={insights} />
        </div>
      </div>

      {/* Top movers + watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top gainers */}
        <div className="card">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3 flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-terminal-green" />
            Top Gainers
          </div>
          <div className="space-y-2">
            {topGainers.map((h) => (
              <div key={h.symbol} className="flex items-center gap-3 text-xs">
                <span className="font-mono font-semibold text-text-primary w-12">{h.symbol}</span>
                <span className="text-text-muted flex-1 truncate">{h.name}</span>
                <span className="font-numeric text-terminal-green">
                  {formatPercent(h.unrealizedPnlPct)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top losers */}
        <div className="card">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3 flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-terminal-red rotate-180" />
            Underperformers
          </div>
          <div className="space-y-2">
            {topLosers.map((h) => (
              <div key={h.symbol} className="flex items-center gap-3 text-xs">
                <span className="font-mono font-semibold text-text-primary w-12">{h.symbol}</span>
                <span className="text-text-muted flex-1 truncate">{h.name}</span>
                <span className="font-numeric text-terminal-red">
                  {formatPercent(h.unrealizedPnlPct)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Weekly allocation reminder */}
        <div className="card">
          <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3 flex items-center gap-2">
            <Target className="w-3.5 h-3.5 text-terminal-purple" />
            Weekly $5K Allocation
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'Long-Term Compounders', pct: 70, color: '#3b82f6', desc: '$3,500 · 3–10yr horizon' },
              { label: 'Medium-Term', pct: 20, color: '#a78bfa', desc: '$1,000 · 6–24 months' },
              { label: 'Tactical Trades', pct: 10, color: '#f59e0b', desc: '$500 · Days to weeks' },
            ].map(({ label, pct, color, desc }) => (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-secondary">{label}</span>
                  <span className="font-numeric text-text-muted">{pct}%</span>
                </div>
                <div className="h-1.5 bg-border rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                </div>
                <div className="text-[10px] text-text-muted">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Stocks to Watch This Week */}
      <WeeklyWatchlistPanel
        watchlist={watchlist}
        loading={watchlistLoading}
        isStale={isStale}
        watchlistDate={watchlistDate}
        onRefresh={loadWatchlist}
      />

      {/* Quick navigation */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { href: '/portfolio', label: 'Full Portfolio', icon: Briefcase, desc: 'All positions & P&L' },
          { href: '/analytics', label: 'Analytics', icon: BarChart3, desc: 'Risk metrics & benchmarks' },
          { href: '/buckets', label: 'Buckets', icon: Target, desc: 'Manage investment horizons' },
          { href: '/copilot', label: 'AI Copilot', icon: Sparkles, desc: 'Ask anything about your portfolio' },
        ].map(({ href, label, icon: Icon, desc }) => (
          <Link key={href} href={href} className="card-hover">
            <Icon className="w-4 h-4 text-terminal-cyan mb-2" />
            <div className="text-sm font-medium text-text-primary">{label}</div>
            <div className="text-xs text-text-muted mt-0.5">{desc}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}

// ── Weekly Watchlist Panel ────────────────────────────────────────────────────

const BUCKET_PILL: Record<string, string> = {
  'long-term': 'bg-blue-500/15 text-blue-400 border border-blue-500/30',
  'medium-term': 'bg-purple-500/15 text-purple-400 border border-purple-500/30',
  'tactical': 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
}

const ACTION_ICON: Record<string, React.ReactNode> = {
  BUY: <Flame className="w-3 h-3 text-terminal-green" />,
  ADD_TO_POSITION: <PlusCircle className="w-3 h-3 text-terminal-cyan" />,
  WATCH: <Eye className="w-3 h-3 text-text-muted" />,
}

const ACTION_COLOR: Record<string, string> = {
  BUY: 'text-terminal-green',
  ADD_TO_POSITION: 'text-terminal-cyan',
  WATCH: 'text-text-muted',
}

function ConfidenceDots({ value }: { value: number }) {
  const filled = Math.round(value * 5)
  return (
    <div className="flex gap-0.5 items-center">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={`w-1.5 h-1.5 rounded-full ${i < filled ? 'bg-terminal-cyan' : 'bg-border'}`}
        />
      ))}
    </div>
  )
}

function WeeklyWatchlistPanel({
  watchlist,
  loading,
  isStale,
  watchlistDate,
  onRefresh,
}: {
  watchlist: WatchlistStock[]
  loading: boolean
  isStale: boolean
  watchlistDate: string | null
  onRefresh: () => void
}) {
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-terminal-cyan" />
          <span className="text-sm font-semibold text-text-primary">Top Stocks to Watch This Week</span>
          <span className="text-[10px] text-text-muted border border-border rounded px-1.5 py-0.5">
            AI · Strategy-Driven · Daily
          </span>
          {watchlistDate && !isStale && (
            <span className="text-[10px] text-terminal-green border border-terminal-green/20 bg-terminal-green/5 rounded px-1.5 py-0.5">
              Updated today
            </span>
          )}
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-1.5 text-xs text-terminal-cyan border border-terminal-cyan/30 hover:bg-terminal-cyan/10 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading && watchlist.length === 0 && (
        <div className="flex flex-col items-center justify-center py-10 space-y-3">
          <div className="w-6 h-6 border-2 border-terminal-cyan/30 border-t-terminal-cyan rounded-full animate-spin" />
          <p className="text-xs text-text-muted">Analyzing market conditions &amp; strategy fit…</p>
        </div>
      )}

      {loading && watchlist.length === 0 && (
        <div className="flex flex-col items-center justify-center py-10 space-y-3">
          <div className="w-6 h-6 border-2 border-terminal-cyan/30 border-t-terminal-cyan rounded-full animate-spin" />
          <p className="text-xs text-text-muted">Analyzing market conditions &amp; strategy fit…</p>
        </div>
      )}

      {watchlist.length > 0 && (
        <div className="space-y-2">
          {watchlist.map((stock) => (
            <div key={stock.symbol} className="border border-border rounded-lg overflow-hidden">
              {/* Row summary */}
              <button
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-surface/60 transition-colors text-left"
                onClick={() => setExpanded(expanded === stock.symbol ? null : stock.symbol)}
              >
                {/* Action icon */}
                <div className="flex items-center gap-1 w-28 shrink-0">
                  {ACTION_ICON[stock.action]}
                  <span className={`text-[10px] font-semibold uppercase ${ACTION_COLOR[stock.action]}`}>
                    {stock.action.replace('_', ' ')}
                  </span>
                </div>

                {/* Symbol + name */}
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="font-mono font-bold text-sm text-text-primary w-14 shrink-0">{stock.symbol}</span>
                  <span className="text-xs text-text-muted truncate">{stock.name}</span>
                  {stock.alreadyOwned && (
                    <span className="text-[9px] bg-terminal-cyan/10 text-terminal-cyan border border-terminal-cyan/20 rounded px-1 shrink-0">
                      OWNED
                    </span>
                  )}
                </div>

                {/* Bucket */}
                <span className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 ${BUCKET_PILL[stock.bucket] || BUCKET_PILL['long-term']}`}>
                  {stock.bucket}
                </span>

                {/* Capital */}
                <span className="text-xs font-numeric text-text-secondary shrink-0 w-14 text-right">
                  ${(stock.suggestedPositionPct * 50).toFixed(0)}
                </span>

                {/* Confidence */}
                <div className="shrink-0">
                  <ConfidenceDots value={stock.confidence} />
                </div>

                {/* R:R */}
                <span className="text-xs font-numeric text-terminal-cyan shrink-0 w-10 text-right">
                  {stock.riskReward}
                </span>

                {/* Expand arrow */}
                <ArrowRight className={`w-3.5 h-3.5 text-text-muted shrink-0 transition-transform ${expanded === stock.symbol ? 'rotate-90' : ''}`} />
              </button>

              {/* Expanded details */}
              {expanded === stock.symbol && (
                <div className="border-t border-border bg-surface/40 px-4 py-3 space-y-3 text-xs">
                  <p className="text-text-secondary leading-relaxed">{stock.thesis}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="text-[10px] font-semibold uppercase text-terminal-green tracking-wider">Bull Case</div>
                      <p className="text-text-muted">{stock.bullCase}</p>
                      <div className="mt-2">
                        {stock.keyCatalysts.map((c, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-[11px] text-text-secondary">
                            <span className="text-terminal-green mt-0.5">▸</span>{c}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[10px] font-semibold uppercase text-terminal-red tracking-wider">Bear Case</div>
                      <p className="text-text-muted">{stock.bearCase}</p>
                      <div className="mt-2">
                        {stock.keyRisks.map((r, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-[11px] text-text-secondary">
                            <span className="text-terminal-red mt-0.5">▸</span>{r}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 pt-1 border-t border-border/50 text-[11px] text-text-muted">
                    <span>Suggested: <span className="text-text-primary font-numeric">${(stock.suggestedPositionPct * 50).toFixed(0)}</span> of $5K capital ({stock.suggestedPositionPct.toFixed(0)}%)</span>
                    <span>R:R <span className="text-terminal-cyan font-numeric">{stock.riskReward}</span></span>
                    <span>Confidence <span className="text-text-primary">{(stock.confidence * 100).toFixed(0)}%</span></span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[500px] space-y-6 animate-fade-in">
      <div className="text-center space-y-3">
        <div className="w-16 h-16 rounded-2xl bg-terminal-cyan/10 border border-terminal-cyan/20 flex items-center justify-center mx-auto">
          <Upload className="w-7 h-7 text-terminal-cyan" />
        </div>
        <h2 className="text-xl font-semibold text-text-primary">Upload your Alpaca portfolio</h2>
        <p className="text-sm text-text-secondary max-w-md">
          Export your positions CSV from Alpaca and upload it here to unlock AI-powered
          analytics, risk metrics, sector analysis, and your investment copilot.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full max-w-2xl">
        {[
          { icon: BarChart3, label: 'Risk Metrics', desc: 'Sharpe, Sortino, Beta, VaR' },
          { icon: TrendingUp, label: 'Performance', desc: 'vs SPY & QQQ benchmarks' },
          { icon: Target, label: 'Buckets', desc: '3yr / 6yr / 10yr horizons' },
          { icon: Sparkles, label: 'AI Copilot', desc: 'Ask anything about your portfolio' },
        ].map(({ icon: Icon, label, desc }) => (
          <div key={label} className="card text-center">
            <Icon className="w-5 h-5 text-terminal-cyan mx-auto mb-2" />
            <div className="text-xs font-medium text-text-primary">{label}</div>
            <div className="text-[10px] text-text-muted mt-0.5">{desc}</div>
          </div>
        ))}
      </div>

      <Link href="/upload" className="btn-primary text-sm">
        <Upload className="w-4 h-4" />
        Upload Portfolio CSV
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  )
}
