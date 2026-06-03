'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Briefcase,
  BarChart3,
  PieChart,
  Target,
  Upload,
  Bot,
  Zap,
  TrendingUp,
  Building2,
  GitCompare,
  Star,
} from 'lucide-react'

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/top-stocks', label: 'Top Picks Today', icon: Star },
  { href: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/sectors', label: 'Sectors', icon: PieChart },
  { href: '/buckets', label: 'Buckets', icon: Target },
  { href: '/hedge-funds', label: 'Hedge Funds', icon: Building2 },
  { href: '/gap-analysis', label: 'Gap Analysis', icon: GitCompare },
  { href: '/copilot', label: 'AI Copilot', icon: Bot },
  { href: '/upload', label: 'Upload', icon: Upload },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-56 bg-terminal-elevated border-r border-terminal-border flex flex-col shrink-0">
      {/* Logo */}
      <div className="p-4 border-b border-terminal-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-terminal-cyan/10 border border-terminal-cyan/30 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 text-terminal-cyan" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-text-primary leading-none truncate">
              WaveTrader
            </div>
            <div className="text-[10px] text-text-muted mt-0.5">AI Investment Copilot</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
                isActive
                  ? 'bg-terminal-cyan/10 text-terminal-cyan border border-terminal-cyan/20 glow-cyan'
                  : 'text-text-secondary hover:text-text-primary hover:bg-terminal-hover'
              )}
            >
              <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-terminal-cyan' : '')} />
              <span className="truncate">{label}</span>
              {href === '/copilot' && (
                <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded bg-terminal-cyan/20 text-terminal-cyan font-medium shrink-0">
                  AI
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Divider + market status */}
      <div className="p-3 border-t border-terminal-border space-y-2">
        <Link
          href="/upload"
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg bg-terminal-cyan/10 border border-terminal-cyan/20 text-terminal-cyan text-xs font-medium hover:bg-terminal-cyan/20 transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          Upload Weekly CSV
        </Link>
        <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-text-muted">
          <div className="w-1.5 h-1.5 rounded-full bg-terminal-green animate-pulse-slow" />
          <span>System Ready</span>
          <TrendingUp className="w-3 h-3 ml-auto" />
        </div>
      </div>
    </aside>
  )
}
