'use client'

import { cn } from '@/lib/utils'
import type { AIInsight } from '@/types/analytics'
import {
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Info,
  Sparkles,
  ExternalLink,
  Loader2,
} from 'lucide-react'

interface AIInsightsPanelProps {
  insights: AIInsight[]
  isLoading?: boolean
  onRefresh?: () => void
}

const insightIcons = {
  opportunity: TrendingUp,
  risk: AlertTriangle,
  rebalance: RefreshCw,
  warning: AlertTriangle,
  info: Info,
}

const insightColors = {
  opportunity: 'text-terminal-green',
  risk: 'text-terminal-red',
  rebalance: 'text-terminal-amber',
  warning: 'text-terminal-orange',
  info: 'text-terminal-cyan',
}

const confidenceLabel = (c: number) => {
  if (c >= 0.8) return { text: 'High', color: 'text-terminal-green' }
  if (c >= 0.6) return { text: 'Medium', color: 'text-terminal-amber' }
  return { text: 'Low', color: 'text-text-muted' }
}

export default function AIInsightsPanel({
  insights,
  isLoading,
  onRefresh,
}: AIInsightsPanelProps) {
  return (
    <div className="card flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-terminal-cyan" />
          <span className="text-sm font-semibold text-text-primary">AI Insights</span>
          {insights.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-terminal-cyan/20 text-terminal-cyan font-medium">
              {insights.length}
            </span>
          )}
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="btn-ghost p-1.5"
            title="Regenerate insights"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isLoading && 'animate-spin')} />
          </button>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <Loader2 className="w-6 h-6 text-terminal-cyan animate-spin mx-auto" />
            <p className="text-xs text-text-muted">Analyzing portfolio…</p>
          </div>
        </div>
      ) : insights.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2 px-4">
            <Sparkles className="w-8 h-8 text-text-muted mx-auto" />
            <p className="text-sm text-text-secondary">No insights yet</p>
            <p className="text-xs text-text-muted">
              Upload a portfolio to generate AI-powered insights
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {insights.map((insight) => {
            const Icon = insightIcons[insight.type]
            const color = insightColors[insight.type]
            const conf = confidenceLabel(insight.confidence)

            return (
              <div
                key={insight.id}
                className={cn('insight-' + insight.type, 'rounded-r-lg pl-3 pr-3 py-3')}
              >
                <div className="flex items-start gap-2">
                  <Icon className={cn('w-3.5 h-3.5 mt-0.5 shrink-0', color)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={cn('text-xs font-semibold', color)}>{insight.title}</span>
                      <span className={cn('text-[9px] ml-auto shrink-0 font-medium', conf.color)}>
                        {conf.text}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">{insight.body}</p>
                    {insight.symbols.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {insight.symbols.map((s) => (
                          <span
                            key={s}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-terminal-elevated border border-terminal-border text-text-secondary font-mono"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                    {insight.action && (
                      <div className="mt-2 text-[10px] text-text-muted italic">{insight.action}</div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
