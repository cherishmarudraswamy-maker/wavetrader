'use client'

import Link from 'next/link'
import { usePortfolioStore } from '@/store/portfolioStore'
import { formatCurrency, formatPercent, formatDate } from '@/lib/utils'
import { Bell, Upload, Calendar, ChevronDown } from 'lucide-react'

export default function Header() {
  const { currentPortfolio, lastUploadDate } = usePortfolioStore()

  return (
    <header className="h-14 bg-terminal-elevated border-b border-terminal-border flex items-center px-5 gap-4 shrink-0">
      {currentPortfolio ? (
        <div className="flex items-center gap-5 min-w-0">
          {/* Total value */}
          <div className="shrink-0">
            <div className="text-[9px] text-text-muted uppercase tracking-wider font-medium">
              Portfolio Value
            </div>
            <div className="text-sm font-semibold font-numeric text-text-primary leading-tight">
              {formatCurrency(currentPortfolio.totalValue)}
            </div>
          </div>

          <div className="h-7 w-px bg-terminal-border" />

          {/* P&L */}
          <div className="shrink-0">
            <div className="text-[9px] text-text-muted uppercase tracking-wider font-medium">
              Unrealized P&amp;L
            </div>
            <div
              className={`text-sm font-semibold font-numeric leading-tight ${
                currentPortfolio.totalUnrealizedPnl >= 0
                  ? 'text-terminal-green'
                  : 'text-terminal-red'
              }`}
            >
              {formatCurrency(currentPortfolio.totalUnrealizedPnl)}
              <span className="text-[11px] ml-1 opacity-75">
                ({formatPercent(currentPortfolio.totalUnrealizedPnlPct)})
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-terminal-border" />

          {/* Holdings */}
          <div className="shrink-0">
            <div className="text-[9px] text-text-muted uppercase tracking-wider font-medium">
              Positions
            </div>
            <div className="text-sm font-semibold font-numeric text-text-primary leading-tight">
              {currentPortfolio.holdings.length}
            </div>
          </div>

          <div className="h-7 w-px bg-terminal-border" />

          {/* Cash */}
          <div className="shrink-0">
            <div className="text-[9px] text-text-muted uppercase tracking-wider font-medium">
              Cash
            </div>
            <div className="text-sm font-semibold font-numeric text-text-primary leading-tight">
              {formatCurrency(currentPortfolio.cashBalance)}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-sm text-text-muted">
          No portfolio loaded —{' '}
          <Link href="/upload" className="text-terminal-cyan hover:underline">
            upload your weekly CSV
          </Link>{' '}
          to get started
        </div>
      )}

      {/* Right side */}
      <div className="ml-auto flex items-center gap-2 shrink-0">
        {lastUploadDate && (
          <div className="hidden md:flex items-center gap-1.5 text-xs text-text-muted border border-terminal-border rounded-lg px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Last upload: {formatDate(lastUploadDate)}</span>
          </div>
        )}
        <Link
          href="/upload"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-terminal-cyan/10 border border-terminal-cyan/20 text-terminal-cyan text-xs font-medium hover:bg-terminal-cyan/20 transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Upload</span>
        </Link>
        <button className="p-2 rounded-lg hover:bg-terminal-hover text-text-secondary hover:text-text-primary transition-colors">
          <Bell className="w-4 h-4" />
        </button>
      </div>
    </header>
  )
}
