'use client'

import { useState, useMemo } from 'react'
import { formatCurrency, formatPercent, getPnlColor, getPnlBadgeClass, BUCKET_CONFIG, SECTOR_COLORS, cn } from '@/lib/utils'
import type { Holding } from '@/types/portfolio'
import { ChevronUp, ChevronDown, ChevronsUpDown, Search, Filter } from 'lucide-react'

interface HoldingsTableProps {
  holdings: Holding[]
  onRowClick?: (holding: Holding) => void
}

type SortKey = keyof Holding
type SortDir = 'asc' | 'desc'

export default function HoldingsTable({ holdings, onRowClick }: HoldingsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('marketValue')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [search, setSearch] = useState('')
  const [bucketFilter, setBucketFilter] = useState<string>('all')

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  const filtered = useMemo(() => {
    let result = [...holdings]
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (h) =>
          h.symbol.toLowerCase().includes(q) ||
          h.name.toLowerCase().includes(q) ||
          h.sector.toLowerCase().includes(q)
      )
    }
    if (bucketFilter !== 'all') {
      result = result.filter((h) => h.bucket === bucketFilter)
    }
    result.sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (av === null || av === undefined) return 1
      if (bv === null || bv === undefined) return -1
      const cmp = av < bv ? -1 : av > bv ? 1 : 0
      return sortDir === 'asc' ? cmp : -cmp
    })
    return result
  }, [holdings, search, bucketFilter, sortKey, sortDir])

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ChevronsUpDown className="w-3 h-3 text-text-muted" />
    return sortDir === 'asc' ? (
      <ChevronUp className="w-3 h-3 text-terminal-cyan" />
    ) : (
      <ChevronDown className="w-3 h-3 text-terminal-cyan" />
    )
  }

  const Col = ({
    col,
    label,
    className,
  }: {
    col: SortKey
    label: string
    className?: string
  }) => (
    <th
      className={cn('px-3 py-2 text-left text-[10px] font-medium text-text-muted uppercase tracking-wider bg-terminal-elevated border-b border-terminal-border cursor-pointer hover:text-text-secondary select-none', className)}
      onClick={() => handleSort(col)}
    >
      <div className="flex items-center gap-1">
        {label}
        <SortIcon col={col} />
      </div>
    </th>
  )

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
          <input
            type="text"
            placeholder="Search symbol, name, sector…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-dark w-full pl-8 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-text-muted" />
          <select
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value)}
            className="input-dark text-xs py-1.5"
          >
            <option value="all">All Buckets</option>
            {Object.entries(BUCKET_CONFIG).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs text-text-muted ml-auto">
          {filtered.length} of {holdings.length} positions
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-terminal-border">
        <table className="data-table">
          <thead>
            <tr>
              <Col col="symbol" label="Symbol" className="w-24" />
              <Col col="name" label="Name" className="min-w-[160px]" />
              <Col col="sector" label="Sector" className="min-w-[120px]" />
              <Col col="qty" label="Qty" className="w-20 text-right" />
              <Col col="entryPrice" label="Entry" className="w-24 text-right" />
              <Col col="currentPrice" label="Price" className="w-24 text-right" />
              <Col col="marketValue" label="Mkt Value" className="w-28 text-right" />
              <Col col="unrealizedPnl" label="P&L" className="w-28 text-right" />
              <Col col="unrealizedPnlPct" label="P&L %" className="w-20 text-right" />
              <Col col="portfolioWeight" label="Weight" className="w-20 text-right" />
              <Col col="bucket" label="Bucket" className="w-24" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={11} className="text-center py-12 text-text-muted text-sm">
                  No holdings match your filter
                </td>
              </tr>
            ) : (
              filtered.map((h) => {
                const bucketCfg = BUCKET_CONFIG[h.bucket]
                const sectorColor = SECTOR_COLORS[h.sector] || SECTOR_COLORS.Other

                return (
                  <tr
                    key={h.id}
                    onClick={() => onRowClick?.(h)}
                    className={cn(onRowClick && 'cursor-pointer')}
                  >
                    <td className="px-3 py-2.5 border-b border-terminal-border/50">
                      <span className="font-mono font-semibold text-text-primary text-xs">
                        {h.symbol}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50">
                      <span className="text-xs text-text-secondary truncate max-w-[180px] block">
                        {h.name}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50">
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded font-medium"
                        style={{
                          color: sectorColor,
                          background: sectorColor + '18',
                          border: `1px solid ${sectorColor}30`,
                        }}
                      >
                        {h.sector}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50 text-right">
                      <span className="text-xs font-numeric text-text-secondary">{h.qty}</span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50 text-right">
                      <span className="text-xs font-numeric text-text-secondary">
                        {formatCurrency(h.entryPrice)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50 text-right">
                      <span className="text-xs font-numeric text-text-primary font-medium">
                        {formatCurrency(h.currentPrice)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50 text-right">
                      <span className="text-xs font-numeric font-semibold text-text-primary">
                        {formatCurrency(h.marketValue)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50 text-right">
                      <span className={cn('text-xs font-numeric font-medium', getPnlColor(h.unrealizedPnl))}>
                        {formatCurrency(h.unrealizedPnl)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50 text-right">
                      <span
                        className={cn(
                          'text-[10px] font-numeric px-1.5 py-0.5 rounded',
                          getPnlBadgeClass(h.unrealizedPnlPct)
                        )}
                      >
                        {formatPercent(h.unrealizedPnlPct)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50 text-right">
                      <span className="text-xs font-numeric text-text-muted">
                        {h.portfolioWeight.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-b border-terminal-border/50">
                      <span
                        className={cn(
                          'text-[10px] px-1.5 py-0.5 rounded font-medium',
                          bucketCfg.textColor,
                          bucketCfg.bgColor,
                          `border ${bucketCfg.borderColor}`
                        )}
                      >
                        {bucketCfg.shortLabel}
                      </span>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
