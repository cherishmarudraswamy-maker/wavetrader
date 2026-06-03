'use client'

import FileUploader from '@/components/upload/FileUploader'
import { usePortfolioStore } from '@/store/portfolioStore'
import { formatCurrency, formatPercent, formatDate } from '@/lib/utils'
import { Upload, Clock, Trash2 } from 'lucide-react'

export default function UploadPage() {
  const { snapshots, clearSnapshots } = usePortfolioStore()

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-lg font-semibold text-text-primary flex items-center gap-2">
          <Upload className="w-5 h-5 text-terminal-cyan" />
          Weekly Portfolio Upload
        </h1>
        <p className="text-xs text-text-muted mt-0.5">
          Upload your Alpaca positions CSV every week to track performance, compute risk metrics,
          and feed the AI copilot
        </p>
      </div>

      <FileUploader />

      {/* Upload history */}
      {snapshots.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
              <Clock className="w-4 h-4 text-text-muted" />
              Upload History ({snapshots.length} snapshots)
            </div>
            <button
              onClick={clearSnapshots}
              className="btn-ghost text-xs text-terminal-red hover:text-terminal-red"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          </div>
          <div className="space-y-0 overflow-hidden rounded-lg border border-terminal-border">
            {snapshots.map((snap, i) => (
              <div
                key={snap.id}
                className="flex items-center gap-4 px-4 py-3 text-xs border-b border-terminal-border/50 last:border-b-0 hover:bg-terminal-hover/50 transition-colors"
              >
                <div className="text-text-muted w-6 text-center font-numeric shrink-0">
                  #{snapshots.length - i}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-text-secondary truncate">{snap.filename}</div>
                  <div className="text-text-muted text-[10px] mt-0.5">{formatDate(snap.uploadDate)}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-numeric text-text-primary font-medium">
                    {formatCurrency(snap.totalValue)}
                  </div>
                </div>
                <div className="text-right shrink-0 w-20">
                  <span
                    className={`font-numeric text-xs font-medium ${
                      snap.totalPnl >= 0 ? 'text-terminal-green' : 'text-terminal-red'
                    }`}
                  >
                    {snap.totalPnl >= 0 ? '+' : ''}{formatCurrency(snap.totalPnl, 0)}
                  </span>
                  <div className={`font-numeric text-[10px] ${snap.totalPnlPct >= 0 ? 'text-terminal-green' : 'text-terminal-red'}`}>
                    {formatPercent(snap.totalPnlPct)}
                  </div>
                </div>
                <div className="text-text-muted shrink-0 w-16 text-right">
                  {snap.holdingsCount} pos
                </div>
                {i === 0 && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-terminal-cyan/20 text-terminal-cyan border border-terminal-cyan/20 font-medium shrink-0">
                    LATEST
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
