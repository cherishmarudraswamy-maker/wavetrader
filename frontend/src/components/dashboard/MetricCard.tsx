import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface MetricCardProps {
  label: string
  value: string
  subValue?: string
  change?: number
  changeLabel?: string
  icon?: LucideIcon
  iconColor?: string
  accent?: 'cyan' | 'green' | 'red' | 'amber' | 'purple'
  className?: string
}

const accentStyles = {
  cyan: 'border-terminal-cyan/20 bg-terminal-cyan/5',
  green: 'border-terminal-green/20 bg-terminal-green/5',
  red: 'border-terminal-red/20 bg-terminal-red/5',
  amber: 'border-terminal-amber/20 bg-terminal-amber/5',
  purple: 'border-terminal-purple/20 bg-terminal-purple/5',
}

const iconStyles = {
  cyan: 'bg-terminal-cyan/10 text-terminal-cyan border-terminal-cyan/20',
  green: 'bg-terminal-green/10 text-terminal-green border-terminal-green/20',
  red: 'bg-terminal-red/10 text-terminal-red border-terminal-red/20',
  amber: 'bg-terminal-amber/10 text-terminal-amber border-terminal-amber/20',
  purple: 'bg-terminal-purple/10 text-terminal-purple border-terminal-purple/20',
}

export default function MetricCard({
  label,
  value,
  subValue,
  change,
  changeLabel,
  icon: Icon,
  accent = 'cyan',
  className,
}: MetricCardProps) {
  const isPositive = change !== undefined && change > 0
  const isNegative = change !== undefined && change < 0

  return (
    <div
      className={cn(
        'card border animate-fade-in',
        accentStyles[accent],
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] text-text-muted uppercase tracking-wider font-medium mb-1.5">
            {label}
          </div>
          <div className="text-xl font-semibold font-numeric text-text-primary leading-none truncate">
            {value}
          </div>
          {subValue && (
            <div className="text-xs text-text-secondary mt-1 font-numeric">{subValue}</div>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'w-9 h-9 rounded-lg border flex items-center justify-center shrink-0',
              iconStyles[accent]
            )}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {change !== undefined && (
        <div className="mt-3 flex items-center gap-1.5">
          <div
            className={cn(
              'flex items-center gap-1 text-xs font-numeric',
              isPositive && 'text-terminal-green',
              isNegative && 'text-terminal-red',
              !isPositive && !isNegative && 'text-text-muted'
            )}
          >
            {isPositive ? (
              <TrendingUp className="w-3 h-3" />
            ) : isNegative ? (
              <TrendingDown className="w-3 h-3" />
            ) : (
              <Minus className="w-3 h-3" />
            )}
            <span>
              {isPositive ? '+' : ''}
              {change.toFixed(2)}%
            </span>
          </div>
          {changeLabel && (
            <span className="text-xs text-text-muted">{changeLabel}</span>
          )}
        </div>
      )}
    </div>
  )
}
