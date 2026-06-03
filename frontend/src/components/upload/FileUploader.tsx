'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { usePortfolioStore } from '@/store/portfolioStore'
import { portfolioApi } from '@/lib/api'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'
import type { Portfolio } from '@/types/portfolio'
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ChevronRight,
  Info,
} from 'lucide-react'

type UploadState = 'idle' | 'parsing' | 'success' | 'error'

export default function FileUploader() {
  const { bucketAssignments, setCurrentPortfolio, addSnapshot, setLastUploadDate, bumpUploadVersion } =
    usePortfolioStore()
  const [state, setState] = useState<UploadState>('idle')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<Portfolio | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    setSelectedFile(file)
    setPreview(null)
    setError(null)
    setState('idle')
    setConfirmed(false)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    },
    maxFiles: 1,
  })

  const handleUpload = async () => {
    if (!selectedFile) return
    setState('parsing')
    setError(null)
    try {
      const portfolio = await portfolioApi.upload(selectedFile, bucketAssignments)
      setPreview(portfolio)
      setState('success')
    } catch (err) {
      setState('error')
      setError(err instanceof Error ? err.message : 'Upload failed')
    }
  }

  const handleConfirm = () => {
    if (!preview) return
    setCurrentPortfolio(preview)
    addSnapshot({
      id: preview.id,
      uploadDate: preview.uploadDate,
      filename: preview.filename,
      totalValue: preview.totalValue,
      totalPnl: preview.totalUnrealizedPnl,
      totalPnlPct: preview.totalUnrealizedPnlPct,
      holdingsCount: preview.holdings.length,
    })
    setLastUploadDate(preview.uploadDate)
    bumpUploadVersion()   // triggers re-fetch in all analytics pages
    setConfirmed(true)
  }

  const reset = () => {
    setSelectedFile(null)
    setPreview(null)
    setState('idle')
    setError(null)
    setConfirmed(false)
  }

  if (confirmed && preview) {
    return (
      <div className="card border border-terminal-green/20 bg-terminal-green/5">
        <div className="flex items-center gap-3 mb-4">
          <CheckCircle2 className="w-6 h-6 text-terminal-green" />
          <div>
            <div className="text-sm font-semibold text-terminal-green">Portfolio loaded successfully</div>
            <div className="text-xs text-text-muted">{preview.filename}</div>
          </div>
          <button onClick={reset} className="ml-auto btn-ghost">
            Upload Another
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Value', value: formatCurrency(preview.totalValue) },
            {
              label: 'P&L',
              value: formatCurrency(preview.totalUnrealizedPnl),
              color: preview.totalUnrealizedPnl >= 0 ? 'text-terminal-green' : 'text-terminal-red',
            },
            { label: 'Positions', value: String(preview.holdings.length) },
            { label: 'Cash', value: formatCurrency(preview.cashBalance) },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-terminal-elevated rounded-lg p-3 border border-terminal-border">
              <div className="text-[10px] text-text-muted uppercase tracking-wider">{label}</div>
              <div className={cn('text-sm font-numeric font-semibold mt-1', color ?? 'text-text-primary')}>
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Instructions */}
      <div className="card border border-terminal-cyan/10 bg-terminal-cyan/5">
        <div className="flex gap-2">
          <Info className="w-4 h-4 text-terminal-cyan shrink-0 mt-0.5" />
          <div className="text-xs text-text-secondary space-y-1">
            <p className="font-medium text-terminal-cyan">How to export from Alpaca</p>
            <p>1. Log in to Alpaca → Portfolio → Positions → Download CSV</p>
            <p>2. Also download Account Statement if you want cash balance data</p>
            <p>3. Upload the positions CSV here every week to track performance</p>
          </div>
        </div>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={cn(
          'card border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-200',
          isDragActive
            ? 'border-terminal-cyan bg-terminal-cyan/10'
            : 'border-terminal-border hover:border-terminal-cyan/40 hover:bg-terminal-hover/50'
        )}
      >
        <input {...getInputProps()} />
        <Upload
          className={cn(
            'w-10 h-10 mx-auto mb-3 transition-colors',
            isDragActive ? 'text-terminal-cyan' : 'text-text-muted'
          )}
        />
        {isDragActive ? (
          <p className="text-sm text-terminal-cyan font-medium">Drop your CSV here…</p>
        ) : (
          <>
            <p className="text-sm text-text-primary font-medium mb-1">
              Drop your Alpaca positions CSV here
            </p>
            <p className="text-xs text-text-muted">or click to browse — CSV, XLS, XLSX supported</p>
          </>
        )}
      </div>

      {/* Selected file */}
      {selectedFile && !preview && (
        <div className="card border border-terminal-border">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-terminal-cyan shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm text-text-primary truncate">{selectedFile.name}</div>
              <div className="text-xs text-text-muted">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </div>
            </div>
            <button onClick={reset} className="p-1 hover:bg-terminal-hover rounded text-text-muted hover:text-text-primary">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-4 flex gap-3">
            <button
              onClick={handleUpload}
              disabled={state === 'parsing'}
              className="btn-primary"
            >
              {state === 'parsing' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Parsing &amp; Enriching…
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Parse Portfolio
                </>
              )}
            </button>
            <button onClick={reset} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {state === 'error' && error && (
        <div className="card border border-terminal-red/20 bg-terminal-red/5">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-terminal-red shrink-0" />
            <span className="text-sm text-terminal-red">{error}</span>
          </div>
          <p className="text-xs text-text-muted mt-2">
            Make sure you&apos;re uploading a valid Alpaca positions export. The CSV should contain
            columns: Symbol, Qty, Market Value, Cost Basis, Unrealized P/L.
          </p>
        </div>
      )}

      {/* Preview */}
      {preview && state === 'success' && (
        <div className="card border border-terminal-amber/20 bg-terminal-amber/5 animate-fade-in">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle2 className="w-4 h-4 text-terminal-amber" />
            <span className="text-sm font-semibold text-terminal-amber">Preview — confirm to apply</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              { label: 'Total Value', value: formatCurrency(preview.totalValue) },
              {
                label: 'Unrealized P&L',
                value: `${formatCurrency(preview.totalUnrealizedPnl)} (${formatPercent(preview.totalUnrealizedPnlPct)})`,
                color: preview.totalUnrealizedPnl >= 0 ? 'text-terminal-green' : 'text-terminal-red',
              },
              { label: 'Positions', value: String(preview.holdings.length) },
              { label: 'Cash', value: formatCurrency(preview.cashBalance) },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-terminal-elevated rounded-lg p-3 border border-terminal-border">
                <div className="text-[10px] text-text-muted uppercase tracking-wider mb-1">{label}</div>
                <div className={cn('text-sm font-numeric font-semibold', color ?? 'text-text-primary')}>
                  {value}
                </div>
              </div>
            ))}
          </div>

          {/* Top 5 holdings preview */}
          <div className="text-xs text-text-muted uppercase tracking-wider mb-2">Top Holdings</div>
          <div className="space-y-1 mb-4">
            {preview.holdings.slice(0, 5).map((h) => (
              <div key={h.symbol} className="flex items-center gap-3 text-xs">
                <span className="font-mono font-semibold text-text-primary w-12">{h.symbol}</span>
                <span className="text-text-muted flex-1 truncate">{h.name}</span>
                <span className="font-numeric text-text-secondary">{formatCurrency(h.marketValue)}</span>
                <span
                  className={cn(
                    'font-numeric w-16 text-right',
                    h.unrealizedPnl >= 0 ? 'text-terminal-green' : 'text-terminal-red'
                  )}
                >
                  {formatPercent(h.unrealizedPnlPct)}
                </span>
              </div>
            ))}
            {preview.holdings.length > 5 && (
              <div className="text-xs text-text-muted pl-2">
                + {preview.holdings.length - 5} more positions
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button onClick={handleConfirm} className="btn-primary">
              <CheckCircle2 className="w-4 h-4" />
              Confirm &amp; Apply
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={reset} className="btn-secondary">
              Discard
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
