'use client'

import { useEffect, useState, useCallback } from 'react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { copilotApi } from '@/lib/api'
import type { TopStockPick } from '@/types/analytics'
import {
  Star,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Eye,
  PlusCircle,
  Flame,
  Scissors,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Target,
  ShieldAlert,
  Zap,
  Clock,
  DollarSign,
  BarChart3,
} from 'lucide-react'

// ── Constants ────────────────────────────────────────────────────────────────

const BUCKET_STYLE: Record<string, { pill: string; label: string }> = {
  'long-term':   { pill: 'bg-blue-500/15 text-blue-400 border border-blue-500/30',   label: 'Long-Term' },
  'medium-term': { pill: 'bg-purple-500/15 text-purple-400 border border-purple-500/30', label: 'Mid-Term' },
  'tactical':    { pill: 'bg-amber-500/15 text-amber-400 border border-amber-500/30', label: 'Tactical' },
}

const ACTION_STYLE: Record<string, { icon: React.ReactNode; color: string; bg: string; label: string }> = {
  BUY:              { icon: <Flame className="w-3.5 h-3.5" />,    color: 'text-terminal-green', bg: 'bg-terminal-green/10 border-terminal-green/30', label: 'BUY' },
  ADD_TO_POSITION:  { icon: <PlusCircle className="w-3.5 h-3.5" />, color: 'text-terminal-cyan', bg: 'bg-terminal-cyan/10 border-terminal-cyan/30',   label: 'ADD' },
  WATCH:            { icon: <Eye className="w-3.5 h-3.5" />,       color: 'text-text-muted',     bg: 'bg-border/40 border-border',                     label: 'WATCH' },
  TRIM:             { icon: <Scissors className="w-3.5 h-3.5" />,  color: 'text-terminal-red',   bg: 'bg-terminal-red/10 border-terminal-red/30',      label: 'TRIM' },
}

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(value * 100)
  const color = pct >= 80 ? '#3fb950' : pct >= 60 ? '#58a6ff' : '#e3b341'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-[11px] font-numeric text-text-muted w-7 text-right">{pct}%</span>
    </div>
  )
}

// ── Pick Card ────────────────────────────────────────────────────────────────

function PickCard({ pick }: { pick: TopStockPick }) {
  const [open, setOpen] = useState(false)
  const action = ACTION_STYLE[pick.action] ?? ACTION_STYLE.WATCH
  const bucket = BUCKET_STYLE[pick.bucket] ?? BUCKET_STYLE['long-term']

  return (
    <div className={`border rounded-xl overflow-hidden transition-all ${open ? 'border-terminal-cyan/40 shadow-lg shadow-terminal-cyan/5' : 'border-border hover:border-border-hover'}`}>
      {/* ── Header row ── */}
      <button
        className="w-full text-left px-4 py-3.5 flex items-start gap-3"
        onClick={() => setOpen(!open)}
      >
        {/* Symbol block */}
        <div className="shrink-0 w-14 pt-0.5">
          <div className="font-mono font-bold text-base text-text-primary leading-none">{pick.symbol}</div>
          {pick.alreadyOwned && (
            <span className="text-[9px] text-terminal-cyan bg-terminal-cyan/10 border border-terminal-cyan/20 rounded px-1 mt-1 inline-block">
              OWNED
            </span>
          )}
        </div>

        {/* Name + thesis */}
        <div className="flex-1 min-w-0">
          <div className="text-xs text-text-muted truncate mb-1">{pick.name}</div>
          <div className="text-[11px] text-text-secondary leading-relaxed line-clamp-2">{pick.thesis}</div>
        </div>

        {/* Right-side badges */}
        <div className="shrink-0 flex flex-col items-end gap-1.5 ml-2">
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${action.bg} ${action.color}`}>
            {action.icon}
            {action.label}
          </div>
          <span className={`text-[10px] px-2 py-0.5 rounded-full ${bucket.pill}`}>{bucket.label}</span>
          <div className="flex items-center gap-1 text-[10px] text-text-muted">
            <DollarSign className="w-3 h-3" />
            <span className="font-numeric">${pick.suggestedAmountUsd.toFixed(0)}</span>
          </div>
        </div>

        {/* Expand toggle */}
        <div className="shrink-0 text-text-muted self-center ml-1">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* ── Confidence bar ── */}
      <div className="px-4 pb-3 -mt-1">
        <ConfidenceBar value={pick.confidence} />
      </div>

      {/* ── Expanded detail ── */}
      {open && (
        <div className="border-t border-border bg-surface/40 px-4 py-4 space-y-4 text-xs">
          {/* Bull / Bear */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-terminal-green tracking-wider">
                <TrendingUp className="w-3 h-3" /> Bull Case
              </div>
              <p className="text-text-secondary leading-relaxed">{pick.bullCase}</p>
              <div className="mt-2 space-y-1">
                {pick.keyCatalysts.map((c, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-text-muted">
                    <Zap className="w-3 h-3 text-terminal-green shrink-0 mt-0.5" />
                    {c}
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-terminal-red tracking-wider">
                <TrendingDown className="w-3 h-3" /> Bear Case
              </div>
              <p className="text-text-secondary leading-relaxed">{pick.bearCase}</p>
              <div className="mt-2 space-y-1">
                {pick.keyRisks.map((r, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-text-muted">
                    <ShieldAlert className="w-3 h-3 text-terminal-red shrink-0 mt-0.5" />
                    {r}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tactical trade levels */}
          {pick.bucket === 'tactical' && (pick.entryZone || pick.stopLoss || pick.profitTarget) && (
            <div className="border border-amber-500/20 bg-amber-500/5 rounded-lg p-3 space-y-2">
              <div className="text-[10px] font-semibold uppercase text-amber-400 tracking-wider flex items-center gap-1.5">
                <Target className="w-3 h-3" /> Trade Levels
              </div>
              <div className="grid grid-cols-3 gap-3 text-[11px]">
                {pick.entryZone && (
                  <div>
                    <div className="text-text-muted mb-0.5">Entry Zone</div>
                    <div className="text-terminal-cyan font-medium">{pick.entryZone}</div>
                  </div>
                )}
                {pick.stopLoss && (
                  <div>
                    <div className="text-text-muted mb-0.5">Stop Loss</div>
                    <div className="text-terminal-red font-medium">{pick.stopLoss}</div>
                  </div>
                )}
                {pick.profitTarget && (
                  <div>
                    <div className="text-text-muted mb-0.5">Target</div>
                    <div className="text-terminal-green font-medium">{pick.profitTarget}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer stats */}
          <div className="flex flex-wrap gap-4 pt-1 border-t border-border/50 text-[11px] text-text-muted">
            <span className="flex items-center gap-1">
              <BarChart3 className="w-3 h-3" />
              R:R <span className="text-terminal-cyan font-numeric ml-1">{pick.riskReward}</span>
            </span>
            {pick.timeHorizon && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {pick.timeHorizon}
              </span>
            )}
            <span className="flex items-center gap-1">
              <DollarSign className="w-3 h-3" />
              Deploy <span className="text-text-primary font-numeric ml-1">${pick.suggestedAmountUsd.toFixed(0)}</span>
              <span className="text-text-muted"> of $5K capital</span>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

type BucketFilter = 'all' | 'long-term' | 'medium-term' | 'tactical'

export default function TopStocksPage() {
  const { topStocksReport, topStocksDate, setTopStocksReport } = usePortfolioStore()
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState<BucketFilter>('all')

  const today = new Date().toISOString().slice(0, 10)
  const isStale = topStocksDate !== today

  const generate = useCallback(async () => {
    setLoading(true)
    try {
      const report = await copilotApi.getTopStocksToday()
      setTopStocksReport(report, today)
    } finally {
      setLoading(false)
    }
  }, [setTopStocksReport, today])

  // Auto-generate once per day
  useEffect(() => {
    if (isStale && !loading) {
      generate()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const picks = topStocksReport?.picks ?? []
  const filtered = filter === 'all' ? picks : picks.filter((p) => p.bucket === filter)
  const totalDeployed = picks.reduce((s, p) => s + p.suggestedAmountUsd, 0)

  const filterLabel: Record<BucketFilter, string> = {
    all: `All (${picks.length})`,
    'long-term': `Long-Term (${picks.filter(p => p.bucket === 'long-term').length})`,
    'medium-term': `Mid-Term (${picks.filter(p => p.bucket === 'medium-term').length})`,
    'tactical': `Tactical (${picks.filter(p => p.bucket === 'tactical').length})`,
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Page header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <Star className="w-5 h-5 text-terminal-cyan" />
            <h1 className="text-lg font-semibold text-text-primary">Top Stocks to Pick Today</h1>
            <span className="text-[10px] text-text-muted border border-border rounded px-1.5 py-0.5 font-medium">
              AI · Strategy-Driven · Daily
            </span>
            {topStocksDate === today && !loading && (
              <span className="text-[10px] text-terminal-green border border-terminal-green/20 bg-terminal-green/5 rounded px-1.5 py-0.5">
                Updated today
              </span>
            )}
          </div>
          <p className="text-xs text-text-muted">
            GPT-4o analyzes your portfolio and market conditions daily using your full investment strategy.
          </p>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          className="flex items-center gap-1.5 text-xs text-terminal-cyan border border-terminal-cyan/30 hover:bg-terminal-cyan/10 px-3 py-2 rounded-lg transition-colors disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Analyzing…' : 'Refresh Analysis'}
        </button>
      </div>

      {/* ── Loading skeleton ── */}
      {loading && picks.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-16 space-y-4">
          <div className="relative">
            <div className="w-10 h-10 border-2 border-terminal-cyan/20 border-t-terminal-cyan rounded-full animate-spin" />
            <Star className="w-4 h-4 text-terminal-cyan absolute inset-0 m-auto" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm text-text-primary font-medium">Analyzing market conditions…</p>
            <p className="text-xs text-text-muted max-w-sm">
              GPT-4o is applying your investment strategy — 70% long-term compounders, 20% medium-term, 10% tactical trades.
            </p>
          </div>
        </div>
      )}

      {topStocksReport && !loading && (
        <>
          {/* ── Weekly summary + capital plan ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Market summary */}
            <div className="card lg:col-span-2 space-y-3">
              <div className="text-[10px] font-semibold uppercase text-text-muted tracking-wider flex items-center gap-1.5">
                <CircleDot className="w-3 h-3 text-terminal-cyan" /> Weekly Market Assessment
              </div>
              <p className="text-sm text-text-secondary leading-relaxed">{topStocksReport.weeklySummary}</p>
              {topStocksReport.newCapitalPlan && (
                <div className="border border-terminal-cyan/20 bg-terminal-cyan/5 rounded-lg p-3">
                  <div className="text-[10px] font-semibold uppercase text-terminal-cyan tracking-wider mb-1.5 flex items-center gap-1.5">
                    <DollarSign className="w-3 h-3" /> Deploy This Week's $5,000
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed">{topStocksReport.newCapitalPlan}</p>
                </div>
              )}
            </div>

            {/* Sector rotation + trimming */}
            <div className="card space-y-4">
              <div className="text-[10px] font-semibold uppercase text-text-muted tracking-wider">Portfolio Actions</div>

              {topStocksReport.sectorsToAdd.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold text-terminal-green flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Add Exposure
                  </div>
                  {topStocksReport.sectorsToAdd.map((s) => (
                    <div key={s} className="text-xs text-text-secondary flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-terminal-green shrink-0" />{s}
                    </div>
                  ))}
                </div>
              )}

              {topStocksReport.sectorsToTrim.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold text-terminal-red flex items-center gap-1">
                    <TrendingDown className="w-3 h-3" /> Trim Exposure
                  </div>
                  {topStocksReport.sectorsToTrim.map((s) => (
                    <div key={s} className="text-xs text-text-secondary flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-terminal-red shrink-0" />{s}
                    </div>
                  ))}
                </div>
              )}

              {topStocksReport.positionsToTrim.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold text-amber-400 flex items-center gap-1">
                    <Scissors className="w-3 h-3" /> Positions to Trim
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {topStocksReport.positionsToTrim.map((sym) => (
                      <span key={sym} className="text-[10px] font-mono px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded">
                        {sym}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-border text-[11px] text-text-muted flex justify-between">
                <span>Capital to deploy</span>
                <span className="font-numeric text-terminal-cyan">${totalDeployed.toFixed(0)} / $5,000</span>
              </div>
            </div>
          </div>

          {/* ── Filter tabs ── */}
          <div className="flex items-center gap-2">
            {(['all', 'long-term', 'medium-term', 'tactical'] as BucketFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  filter === f
                    ? 'bg-terminal-cyan/10 border-terminal-cyan/40 text-terminal-cyan'
                    : 'border-border text-text-muted hover:text-text-secondary hover:border-border-hover'
                }`}
              >
                {filterLabel[f]}
              </button>
            ))}
          </div>

          {/* ── Pick cards ── */}
          {filtered.length === 0 ? (
            <div className="card text-center py-10 text-text-muted text-sm">
              No {filter} picks in today's analysis.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((pick) => (
                <PickCard key={pick.symbol} pick={pick} />
              ))}
            </div>
          )}

          {/* ── Generation timestamp ── */}
          <div className="text-center text-[10px] text-text-muted">
            Analysis generated {new Date(topStocksReport.generatedAt).toLocaleString()} · Refreshes automatically each day
          </div>
        </>
      )}
    </div>
  )
}
