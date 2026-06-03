'use client'

import { useEffect, useState } from 'react'
import { usePortfolioStore } from '@/store/portfolioStore'
import RiskMetricsPanel from '@/components/analytics/RiskMetrics'
import PerformanceChart from '@/components/analytics/PerformanceChart'
import DrawdownChart from '@/components/analytics/DrawdownChart'
import { analyticsApi } from '@/lib/api'
import type { RiskMetrics, PerformancePoint, DrawdownPoint } from '@/types/analytics'
import { BarChart3, Upload } from 'lucide-react'
import Link from 'next/link'

export default function AnalyticsPage() {
  const { currentPortfolio, snapshots, uploadVersion } = usePortfolioStore()

  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null)
  const [performanceData, setPerformanceData] = useState<PerformancePoint[]>([])
  const [drawdownData, setDrawdownData] = useState<DrawdownPoint[]>([])
  const [loadingRisk, setLoadingRisk] = useState(false)
  const [loadingPerf, setLoadingPerf] = useState(false)

  useEffect(() => {
    if (!currentPortfolio) return

    setLoadingRisk(true)
    analyticsApi
      .getRiskMetrics()
      .then(setRiskMetrics)
      .catch(console.error)
      .finally(() => setLoadingRisk(false))

    setLoadingPerf(true)
    Promise.all([
      analyticsApi.getPerformanceHistory(),
      analyticsApi.getDrawdown(),
    ])
      .then(([perf, dd]) => {
        setPerformanceData(perf)
        setDrawdownData(dd)
      })
      .catch(console.error)
      .finally(() => setLoadingPerf(false))
  }, [uploadVersion, currentPortfolio?.id])

  if (!currentPortfolio) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <BarChart3 className="w-12 h-12 text-text-muted" />
        <p className="text-text-secondary">Upload a portfolio to see analytics</p>
        <Link href="/upload" className="btn-primary">
          <Upload className="w-4 h-4" /> Upload CSV
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Portfolio Analytics</h1>
          <p className="text-xs text-text-muted mt-0.5">
            {snapshots.length} weekly snapshot{snapshots.length !== 1 ? 's' : ''} · risk metrics vs SPY/QQQ
          </p>
        </div>
        {snapshots.length < 2 && (
          <div className="text-xs text-terminal-amber bg-terminal-amber/10 border border-terminal-amber/20 px-3 py-1.5 rounded-lg">
            Upload more weekly CSVs to unlock full analytics
          </div>
        )}
      </div>

      {/* Risk metrics */}
      <RiskMetricsPanel metrics={riskMetrics} isLoading={loadingRisk} />

      {/* Performance + drawdown */}
      <div className="grid grid-cols-1 gap-4">
        <PerformanceChart data={performanceData} isLoading={loadingPerf} />
        <DrawdownChart data={drawdownData} isLoading={loadingPerf} />
      </div>
    </div>
  )
}
