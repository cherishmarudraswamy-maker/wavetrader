import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number | null | undefined, decimals = 2): string {
  if (value == null || isNaN(value)) return '$—'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatPercent(value: number | null | undefined, decimals = 2, showPlus = true): string {
  if (value == null || isNaN(value)) return '—'
  const sign = showPlus && value > 0 ? '+' : ''
  return `${sign}${value.toFixed(decimals)}%`
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatLargeNumber(value: number): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`
  return `${sign}$${abs.toFixed(2)}`
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatDateShort(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export function getPnlColor(value: number): string {
  if (value > 0) return 'text-terminal-green'
  if (value < 0) return 'text-terminal-red'
  return 'text-text-secondary'
}

export function getPnlBadgeClass(value: number): string {
  if (value > 0) return 'bg-terminal-green/10 text-terminal-green border border-terminal-green/20'
  if (value < 0) return 'bg-terminal-red/10 text-terminal-red border border-terminal-red/20'
  return 'bg-text-muted/10 text-text-secondary border border-text-muted/20'
}

export const BUCKET_CONFIG = {
  'short-term': {
    label: 'Short-Term',
    shortLabel: 'ST',
    description: '6 months – 2 years',
    color: '#ff6b35',
    borderColor: 'border-terminal-orange',
    bgColor: 'bg-terminal-orange/10',
    textColor: 'text-terminal-orange',
    riskLevel: 'very-high' as const,
    targetReturn: 0.30,
    horizon: 'Momentum & Growth Catalysts',
  },
  '3-year': {
    label: '3-Year',
    shortLabel: '3Y',
    description: '3-year horizon',
    color: '#00b4d8',
    borderColor: 'border-terminal-cyan',
    bgColor: 'bg-terminal-cyan/10',
    textColor: 'text-terminal-cyan',
    riskLevel: 'high' as const,
    targetReturn: 0.45,
    horizon: 'High-Growth Compounders',
  },
  '6-year': {
    label: '6-Year',
    shortLabel: '6Y',
    description: '6-year horizon',
    color: '#7c4dff',
    borderColor: 'border-terminal-purple',
    bgColor: 'bg-terminal-purple/10',
    textColor: 'text-terminal-purple',
    riskLevel: 'medium' as const,
    targetReturn: 0.80,
    horizon: 'Sector Leaders',
  },
  '10-year': {
    label: '10-Year',
    shortLabel: '10Y',
    description: '10-year horizon',
    color: '#00e676',
    borderColor: 'border-terminal-green',
    bgColor: 'bg-terminal-green/10',
    textColor: 'text-terminal-green',
    riskLevel: 'low' as const,
    targetReturn: 1.50,
    horizon: 'Wealth Compounders',
  },
  unassigned: {
    label: 'Unassigned',
    shortLabel: '?',
    description: 'Not yet classified',
    color: '#484f58',
    borderColor: 'border-text-muted',
    bgColor: 'bg-text-muted/10',
    textColor: 'text-text-muted',
    riskLevel: 'medium' as const,
    targetReturn: 0,
    horizon: 'Unclassified',
  },
} as const

export const SECTOR_COLORS: Record<string, string> = {
  Technology: '#00b4d8',
  Semiconductors: '#7c4dff',
  'Consumer Discretionary': '#ff6b35',
  Healthcare: '#00e676',
  Financials: '#2979ff',
  Energy: '#ffab00',
  Industrials: '#f06292',
  'Communication Services': '#4dd0e1',
  'Consumer Staples': '#aed581',
  Materials: '#ff8a65',
  'Real Estate': '#ce93d8',
  Utilities: '#80cbc4',
  ETF: '#b0bec5',
  Other: '#78909c',
}

export const SP500_SECTOR_WEIGHTS: Record<string, number> = {
  Technology: 28.5,
  Healthcare: 13.1,
  Financials: 13.0,
  'Consumer Discretionary': 10.5,
  'Communication Services': 8.9,
  Industrials: 8.2,
  'Consumer Staples': 6.0,
  Energy: 3.9,
  Utilities: 2.4,
  'Real Estate': 2.2,
  Materials: 2.1,
  Semiconductors: 0,
}
