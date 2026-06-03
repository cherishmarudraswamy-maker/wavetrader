'use client'

import { useEffect, useState } from 'react'
import {
  hedgeFundApi,
  marketApi,
  type HedgeFundManager,
  type HedgeFundHolding,
  type HedgeFundCompare,
} from '@/lib/api'
import { usePortfolioStore } from '@/store/portfolioStore'
import { formatCurrency } from '@/lib/utils'
import dynamic from 'next/dynamic'

const TVChart = dynamic(() => import('@/components/charts/TVChart'), { ssr: false })

type OHLCVBar = { time: number; open: number; high: number; low: number; close: number; volume: number }

export default function HedgeFundsPage() {
  const { currentPortfolio } = usePortfolioStore()
  const [managers, setManagers] = useState<HedgeFundManager[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [holdings, setHoldings] = useState<HedgeFundHolding[]>([])
  const [compare, setCompare] = useState<HedgeFundCompare | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // TradingView chart state
  const [chartSymbol, setChartSymbol] = useState('')
  const [chartCandles, setChartCandles] = useState<OHLCVBar[]>([])
  const [chartPeriod, setChartPeriod] = useState('1y')
  const [chartLoading, setChartLoading] = useState(false)

  useEffect(() => {
    hedgeFundApi.getManagers().then(setManagers).catch(() => {})
  }, [])

  useEffect(() => {
    if (!selectedId) return
    setLoading(true)
    setError('')
    setHoldings([])
    setCompare(null)

    const symbols = currentPortfolio?.holdings.map((h) => h.symbol) ?? []

    Promise.all([
      hedgeFundApi.getHoldings(selectedId),
      symbols.length ? hedgeFundApi.compare(selectedId, symbols) : Promise.resolve(null),
    ])
      .then(([h, c]) => {
        setHoldings(h)
        setCompare(c)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [selectedId, currentPortfolio])

  async function loadChart(symbol: string) {
    setChartSymbol(symbol)
    setChartLoading(true)
    try {
      const data = await marketApi.getChartData(symbol, chartPeriod, '1d')
      setChartCandles(data.candles)
    } catch {
      setChartCandles([])
    } finally {
      setChartLoading(false)
    }
  }

  const userSymbols = new Set(currentPortfolio?.holdings.map((h) => h.symbol.toUpperCase()) ?? [])
  const selectedManager = managers.find((m) => m.id === selectedId)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Hedge Fund Intelligence</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Quarterly 13F filings from top Wall Street managers vs your portfolio
        </p>
      </div>

      {/* Manager selector */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {managers.map((m) => (
          <button
            key={m.id}
            onClick={() => setSelectedId(m.id)}
            className={`rounded-lg border p-3 text-left transition-all ${
              selectedId === m.id
                ? 'border-cyan-500 bg-cyan-500/10 text-cyan-400'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
            }`}
          >
            <div className="text-xs font-semibold leading-snug">{m.name}</div>
            <div className="mt-1 text-[10px] text-slate-500 leading-tight">{m.style}</div>
          </button>
        ))}
      </div>

      {/* Loading / error */}
      {loading && (
        <div className="flex items-center gap-2 text-cyan-400 text-sm">
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z" />
          </svg>
          Fetching latest 13F filing from SEC EDGAR…
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Overlap summary */}
      {compare && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total HF Positions', value: compare.total_hf_positions, color: 'text-white' },
            { label: 'Overlap with Your Portfolio', value: compare.overlap_count, color: 'text-green-400' },
            {
              label: 'Positions You\'re Missing',
              value: compare.missing.length,
              color: 'text-amber-400',
            },
          ].map((s) => (
            <div key={s.label} className="rounded-lg border border-slate-700 bg-slate-900 p-4">
              <div className={`text-3xl font-bold font-mono ${s.color}`}>{s.value}</div>
              <div className="text-slate-400 text-xs mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Shared positions */}
      {compare && compare.overlap.length > 0 && (
        <div className="rounded-xl border border-slate-700 bg-slate-900">
          <div className="border-b border-slate-700 px-5 py-3">
            <h2 className="text-sm font-semibold text-green-400">
              ✓ Positions You Share with {selectedManager?.name}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-400 text-xs border-b border-slate-800">
                  <th className="px-4 py-2 text-left">Your Symbol</th>
                  <th className="px-4 py-2 text-left">13F Name</th>
                  <th className="px-4 py-2 text-right">HF Market Value</th>
                  <th className="px-4 py-2 text-right">HF Portfolio Weight</th>
                  <th className="px-4 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {compare.overlap.map((h, i) => (
                  <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-mono font-bold text-cyan-400">{h.user_symbol}</td>
                    <td className="px-4 py-3 text-slate-300">{h.name}</td>
                    <td className="px-4 py-3 text-right font-mono text-white">
                      {formatCurrency(h.market_value)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-green-400">
                      {h.weight_pct}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => loadChart(h.user_symbol)}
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

      {/* Top HF holdings */}
      {holdings.length > 0 && (
        <div className="rounded-xl border border-slate-700 bg-slate-900">
          <div className="border-b border-slate-700 px-5 py-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Top Holdings — {selectedManager?.name}
            </h2>
            <span className="text-xs text-slate-500">Latest 13F-HR · Top 50 by AUM</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-400 text-xs border-b border-slate-800">
                  <th className="px-4 py-2 text-left">#</th>
                  <th className="px-4 py-2 text-left">Issuer Name</th>
                  <th className="px-4 py-2 text-right">Market Value</th>
                  <th className="px-4 py-2 text-right">Portfolio Weight</th>
                  <th className="px-4 py-2 text-center">In Your Portfolio</th>
                  <th className="px-4 py-2 text-right">Chart</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((h, i) => {
                  const nameUp = h.name.toUpperCase()
                  const inPortfolio = [...userSymbols].some(
                    (sym) => nameUp.includes(sym) || nameUp.startsWith(sym + ' ')
                  )
                  return (
                    <tr
                      key={i}
                      className={`border-b border-slate-800/50 hover:bg-slate-800/30 ${
                        inPortfolio ? 'bg-green-500/5' : ''
                      }`}
                    >
                      <td className="px-4 py-2 text-slate-500 text-xs">{i + 1}</td>
                      <td className="px-4 py-3 text-slate-200 font-medium">{h.name}</td>
                      <td className="px-4 py-3 text-right font-mono text-white">
                        {formatCurrency(h.market_value)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        <div className="flex items-center justify-end gap-2">
                          <div
                            className="h-1.5 rounded-full bg-cyan-500"
                            style={{ width: `${Math.min(h.weight_pct * 4, 80)}px` }}
                          />
                          <span className="text-cyan-400">{h.weight_pct}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {inPortfolio ? (
                          <span className="text-green-400 text-xs font-semibold">✓ YES</span>
                        ) : (
                          <span className="text-slate-600 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => {
                            // Extract a likely ticker from first word
                            const word = h.name.split(' ')[0].replace(/[^A-Z]/g, '')
                            if (word) loadChart(word)
                          }}
                          className="text-xs text-cyan-400 hover:text-cyan-300 underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TradingView Chart panel */}
      {chartSymbol && (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Price Chart — <span className="text-cyan-400">{chartSymbol}</span>
            </h3>
            <div className="flex gap-2">
              {['3mo', '6mo', '1y', '2y', '5y'].map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setChartPeriod(p)
                    loadChart(chartSymbol)
                  }}
                  className={`px-2 py-1 rounded text-xs font-mono transition-colors ${
                    chartPeriod === p
                      ? 'bg-cyan-500 text-black'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          {chartLoading ? (
            <div className="h-[420px] flex items-center justify-center text-slate-400 text-sm">
              Loading chart data…
            </div>
          ) : (
            <TVChart symbol={chartSymbol} candles={chartCandles} height={420} />
          )}
        </div>
      )}

      {!selectedId && (
        <div className="rounded-xl border border-dashed border-slate-700 p-12 text-center text-slate-500">
          Select a fund manager above to load their latest 13F-HR filing
        </div>
      )}
    </div>
  )
}
