'use client'

import { useEffect, useState, useMemo } from 'react'
import { hedgeFundApi, marketApi, type HedgeFundManager, type HedgeFundHolding } from '@/lib/api'
import { usePortfolioStore } from '@/store/portfolioStore'
import { formatCurrency } from '@/lib/utils'
import dynamic from 'next/dynamic'

const TVChart = dynamic(() => import('@/components/charts/TVChart'), { ssr: false })
type OHLCVBar = { time: number; open: number; high: number; low: number; close: number; volume: number }

interface GapCandidate {
  name: string
  funds: string[]
  fund_count: number
  total_value: number
  total_weight: number
}

export default function GapAnalysisPage() {
  const { currentPortfolio } = usePortfolioStore()
  const [managers, setManagers] = useState<HedgeFundManager[]>([])
  const [allHoldings, setAllHoldings] = useState<Record<string, HedgeFundHolding[]>>({})
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState('')
  const [minFunds, setMinFunds] = useState(2)

  const [chartSymbol, setChartSymbol] = useState('')
  const [chartCandles, setChartCandles] = useState<OHLCVBar[]>([])
  const [chartLoading, setChartLoading] = useState(false)

  useEffect(() => {
    hedgeFundApi.getManagers().then(setManagers).catch(() => {})
  }, [])

  async function runGapAnalysis() {
    if (!managers.length) return
    setLoading(true)
    setAllHoldings({})
    const results: Record<string, HedgeFundHolding[]> = {}

    for (const m of managers) {
      setProgress(`Fetching ${m.name}…`)
      try {
        const h = await hedgeFundApi.getHoldings(m.id)
        results[m.name] = h
      } catch {
        results[m.name] = []
      }
    }
    setAllHoldings(results)
    setProgress('')
    setLoading(false)
  }

  const userSymbols = useMemo(
    () => new Set(currentPortfolio?.holdings.map((h) => h.symbol.toUpperCase()) ?? []),
    [currentPortfolio]
  )

  const gaps = useMemo((): GapCandidate[] => {
    if (!Object.keys(allHoldings).length) return []

    const candidates: Record<string, GapCandidate> = {}

    for (const [fundName, holdings] of Object.entries(allHoldings)) {
      for (const h of holdings) {
        const nameUp = h.name.toUpperCase()
        // Skip if user already owns it
        const userOwns = [...userSymbols].some(
          (sym) => nameUp.includes(sym) || nameUp.startsWith(sym + ' ')
        )
        if (userOwns) continue

        if (!candidates[nameUp]) {
          candidates[nameUp] = {
            name: h.name,
            funds: [],
            fund_count: 0,
            total_value: 0,
            total_weight: 0,
          }
        }
        candidates[nameUp].funds.push(fundName)
        candidates[nameUp].fund_count += 1
        candidates[nameUp].total_value += h.market_value
        candidates[nameUp].total_weight += h.weight_pct ?? 0
      }
    }

    return Object.values(candidates)
      .filter((c) => c.fund_count >= minFunds)
      .sort((a, b) => b.fund_count - a.fund_count || b.total_value - a.total_value)
      .slice(0, 50)
  }, [allHoldings, userSymbols, minFunds])

  async function loadChart(name: string) {
    // Extract first capitalized word as ticker attempt
    const ticker = name.split(' ')[0].replace(/[^A-Z]/gi, '').toUpperCase()
    if (!ticker) return
    setChartSymbol(ticker)
    setChartLoading(true)
    try {
      const data = await marketApi.getChartData(ticker, '1y', '1d')
      setChartCandles(data.candles)
    } catch {
      setChartCandles([])
    } finally {
      setChartLoading(false)
    }
  }

  const totalFunds = managers.length
  const consensus_threshold_options = [2, 3, 4, 5]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Gap Analysis</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Stocks held by top hedge fund managers that are NOT in your portfolio — ranked by smart-money consensus
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-400">Minimum funds owning:</span>
          <div className="flex gap-1">
            {consensus_threshold_options.map((n) => (
              <button
                key={n}
                onClick={() => setMinFunds(n)}
                className={`w-8 h-8 rounded text-xs font-mono font-bold transition-colors ${
                  minFunds === n
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {n}+
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={runGapAnalysis}
          disabled={loading || !managers.length}
          className="px-5 py-2 rounded-lg bg-cyan-500 text-black text-sm font-semibold hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Fetching filings…' : 'Run Gap Analysis'}
        </button>

        {!currentPortfolio && (
          <span className="text-amber-400 text-xs">
            Upload a portfolio first to exclude positions you already own
          </span>
        )}
      </div>

      {/* Progress */}
      {loading && (
        <div className="flex items-center gap-2 text-cyan-400 text-sm">
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z"
            />
          </svg>
          {progress || 'Fetching SEC EDGAR filings…'}
        </div>
      )}

      {/* Results table */}
      {gaps.length > 0 && (
        <div className="rounded-xl border border-slate-700 bg-slate-900">
          <div className="border-b border-slate-700 px-5 py-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Smart-Money Consensus Picks You&apos;re Missing
            </h2>
            <span className="text-xs text-slate-500">
              {gaps.length} candidates · minimum {minFunds} funds
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-400 text-xs border-b border-slate-800">
                  <th className="px-4 py-2 text-left">#</th>
                  <th className="px-4 py-2 text-left">Issuer</th>
                  <th className="px-4 py-2 text-center">Fund Consensus</th>
                  <th className="px-4 py-2 text-right">Aggregate AUM</th>
                  <th className="px-4 py-2 text-left">Owned By</th>
                  <th className="px-4 py-2 text-right">Chart</th>
                </tr>
              </thead>
              <tbody>
                {gaps.map((g, i) => (
                  <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                    <td className="px-4 py-2 text-slate-500 text-xs">{i + 1}</td>
                    <td className="px-4 py-3 text-slate-200 font-medium">{g.name}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {Array.from({ length: totalFunds }).map((_, fi) => (
                          <div
                            key={fi}
                            className={`w-2 h-2 rounded-full ${
                              fi < g.fund_count ? 'bg-purple-500' : 'bg-slate-700'
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-purple-400 font-mono font-bold text-xs">
                          {g.fund_count}/{totalFunds}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-white">
                      {formatCurrency(g.total_value)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {g.funds.map((f) => (
                          <span
                            key={f}
                            className="inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400"
                          >
                            {f.split(' ')[0]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => loadChart(g.name)}
                        className="text-xs text-cyan-400 hover:text-cyan-300 underline"
                      >
                        Chart
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Chart panel */}
      {chartSymbol && (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Price Chart — <span className="text-cyan-400">{chartSymbol}</span>
          </h3>
          {chartLoading ? (
            <div className="h-[400px] flex items-center justify-center text-slate-400 text-sm">
              Loading chart data…
            </div>
          ) : (
            <TVChart symbol={chartSymbol} candles={chartCandles} height={400} />
          )}
          {!chartLoading && chartCandles.length === 0 && (
            <p className="text-slate-500 text-xs text-center">
              Could not load chart for &quot;{chartSymbol}&quot; — SEC 13F uses issuer names, not tickers. Try
              searching the correct ticker manually.
            </p>
          )}
        </div>
      )}

      {!loading && !Object.keys(allHoldings).length && (
        <div className="rounded-xl border border-dashed border-slate-700 p-12 text-center space-y-3">
          <p className="text-slate-400">
            Click <strong className="text-white">Run Gap Analysis</strong> to fetch the latest 13F filings
            from {managers.length} top hedge fund managers and see what smart money owns that you don&apos;t.
          </p>
          {managers.length === 0 && (
            <p className="text-slate-500 text-xs">Waiting for manager list from backend…</p>
          )}
        </div>
      )}
    </div>
  )
}
