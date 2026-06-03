'use client'

import { useState } from 'react'
import { usePortfolioStore } from '@/store/portfolioStore'
import { BUCKET_CONFIG, formatCurrency, formatPercent, cn } from '@/lib/utils'
import type { InvestmentBucket, ConvictionLevel } from '@/types/portfolio'
import { Check, ChevronDown, Target, Edit3 } from 'lucide-react'

const CONVICTION_COLORS: Record<ConvictionLevel, string> = {
  high: 'text-terminal-green',
  medium: 'text-terminal-amber',
  low: 'text-text-muted',
}

export default function BucketManager() {
  const { currentPortfolio, bucketAssignments, setBucketAssignment } = usePortfolioStore()
  const [editingSymbol, setEditingSymbol] = useState<string | null>(null)
  const [editData, setEditData] = useState<{
    bucket: InvestmentBucket
    conviction: ConvictionLevel
    thesis: string
    targetPrice: string
  }>({ bucket: 'unassigned', conviction: 'medium', thesis: '', targetPrice: '' })

  if (!currentPortfolio) {
    return (
      <div className="card flex items-center justify-center py-16">
        <div className="text-center space-y-2">
          <Target className="w-10 h-10 text-text-muted mx-auto" />
          <p className="text-sm text-text-muted">Upload a portfolio to manage buckets</p>
        </div>
      </div>
    )
  }

  const getAssignment = (symbol: string) =>
    bucketAssignments.find((a) => a.symbol === symbol)

  const startEdit = (symbol: string) => {
    const existing = getAssignment(symbol)
    setEditData({
      bucket: existing?.bucket ?? 'unassigned',
      conviction: existing?.conviction ?? 'medium',
      thesis: existing?.thesis ?? '',
      targetPrice: existing?.targetPrice?.toString() ?? '',
    })
    setEditingSymbol(symbol)
  }

  const saveEdit = (symbol: string) => {
    setBucketAssignment({
      symbol,
      bucket: editData.bucket,
      conviction: editData.conviction,
      thesis: editData.thesis,
      targetPrice: editData.targetPrice ? parseFloat(editData.targetPrice) : undefined,
      dateAssigned: new Date().toISOString(),
    })
    setEditingSymbol(null)
  }

  // Group by bucket
  const bucketGroups: Record<string, typeof currentPortfolio.holdings> = {}
  Object.keys(BUCKET_CONFIG).forEach((k) => (bucketGroups[k] = []))

  currentPortfolio.holdings.forEach((h) => {
    const assignment = getAssignment(h.symbol)
    const bucket = assignment?.bucket ?? 'unassigned'
    bucketGroups[bucket].push(h)
  })

  return (
    <div className="space-y-4">
      {/* Bucket overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Object.entries(BUCKET_CONFIG).map(([key, cfg]) => {
          const holdings = bucketGroups[key] || []
          const totalValue = holdings.reduce((s, h) => s + h.marketValue, 0)
          const totalWeight =
            currentPortfolio.totalValue > 0
              ? (totalValue / currentPortfolio.totalValue) * 100
              : 0
          const totalPnl = holdings.reduce((s, h) => s + h.unrealizedPnl, 0)

          return (
            <div
              key={key}
              className={cn('card border', cfg.bgColor, cfg.borderColor)}
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: cfg.color }}
                />
                <span className={cn('text-xs font-semibold', cfg.textColor)}>{cfg.label}</span>
              </div>
              <div className="text-[10px] text-text-muted mb-2">{cfg.description}</div>
              <div className="text-base font-numeric font-semibold text-text-primary">
                {formatCurrency(totalValue)}
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[10px] text-text-muted">{holdings.length} positions</span>
                <span className="text-[10px] font-numeric text-text-secondary">
                  {totalWeight.toFixed(1)}%
                </span>
              </div>
              {totalPnl !== 0 && (
                <div
                  className={cn(
                    'text-[10px] font-numeric mt-1',
                    totalPnl >= 0 ? 'text-terminal-green' : 'text-terminal-red'
                  )}
                >
                  {totalPnl >= 0 ? '+' : ''}{formatCurrency(totalPnl)}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Holdings assignment table */}
      <div className="card">
        <div className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
          <Edit3 className="w-4 h-4 text-terminal-cyan" />
          Assign Investment Buckets
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border">Symbol</th>
                <th className="px-3 py-2 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border">Name</th>
                <th className="px-3 py-2 text-right text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border">Value</th>
                <th className="px-3 py-2 text-right text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border">P&L</th>
                <th className="px-3 py-2 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border w-32">Bucket</th>
                <th className="px-3 py-2 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border w-24">Conviction</th>
                <th className="px-3 py-2 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border">Thesis</th>
                <th className="px-3 py-2 text-center text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border w-16">Save</th>
              </tr>
            </thead>
            <tbody>
              {currentPortfolio.holdings.map((h) => {
                const assignment = getAssignment(h.symbol)
                const isEditing = editingSymbol === h.symbol
                const bucket = assignment?.bucket ?? 'unassigned'
                const bucketCfg = BUCKET_CONFIG[bucket]

                return (
                  <tr key={h.symbol}>
                    <td className="px-3 py-2 border-b border-terminal-border/50">
                      <span className="font-mono font-semibold text-xs text-text-primary">{h.symbol}</span>
                    </td>
                    <td className="px-3 py-2 border-b border-terminal-border/50">
                      <span className="text-xs text-text-secondary truncate max-w-[140px] block">{h.name}</span>
                    </td>
                    <td className="px-3 py-2 border-b border-terminal-border/50 text-right">
                      <span className="text-xs font-numeric">{formatCurrency(h.marketValue)}</span>
                    </td>
                    <td className="px-3 py-2 border-b border-terminal-border/50 text-right">
                      <span className={cn('text-xs font-numeric', h.unrealizedPnl >= 0 ? 'text-terminal-green' : 'text-terminal-red')}>
                        {formatPercent(h.unrealizedPnlPct)}
                      </span>
                    </td>
                    <td className="px-3 py-2 border-b border-terminal-border/50">
                      {isEditing ? (
                        <select
                          value={editData.bucket}
                          onChange={(e) => setEditData({ ...editData, bucket: e.target.value as InvestmentBucket })}
                          className="input-dark text-[10px] py-1 w-full"
                        >
                          {Object.entries(BUCKET_CONFIG).map(([k, c]) => (
                            <option key={k} value={k}>{c.label}</option>
                          ))}
                        </select>
                      ) : (
                        <button
                          onClick={() => startEdit(h.symbol)}
                          className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium flex items-center gap-1', bucketCfg.textColor, bucketCfg.bgColor, `border ${bucketCfg.borderColor}`)}
                        >
                          {bucketCfg.shortLabel}
                          <ChevronDown className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-2 border-b border-terminal-border/50">
                      {isEditing ? (
                        <select
                          value={editData.conviction}
                          onChange={(e) => setEditData({ ...editData, conviction: e.target.value as ConvictionLevel })}
                          className="input-dark text-[10px] py-1 w-full"
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                      ) : (
                        <span className={cn('text-xs', CONVICTION_COLORS[assignment?.conviction ?? 'medium'])}>
                          {assignment?.conviction ?? '—'}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 border-b border-terminal-border/50">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editData.thesis}
                          onChange={(e) => setEditData({ ...editData, thesis: e.target.value })}
                          placeholder="Investment thesis…"
                          className="input-dark text-xs py-1 w-full"
                        />
                      ) : (
                        <span className="text-xs text-text-muted truncate max-w-[200px] block">
                          {assignment?.thesis || <span className="italic text-text-muted/50">Click bucket to edit</span>}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 border-b border-terminal-border/50 text-center">
                      {isEditing ? (
                        <button
                          onClick={() => saveEdit(h.symbol)}
                          className="p-1.5 rounded bg-terminal-cyan/10 border border-terminal-cyan/20 text-terminal-cyan hover:bg-terminal-cyan/20 transition-colors"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      ) : (
                        <button
                          onClick={() => startEdit(h.symbol)}
                          className="p-1.5 rounded hover:bg-terminal-hover text-text-muted hover:text-text-secondary transition-colors"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
