'use client'

import BucketManager from '@/components/buckets/BucketManager'
import { Target } from 'lucide-react'

export default function BucketsPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-3">
        <Target className="w-5 h-5 text-terminal-cyan" />
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Investment Buckets</h1>
          <p className="text-xs text-text-muted mt-0.5">
            Assign each holding to an investment horizon: Short-Term · 3-Year · 6-Year · 10-Year
          </p>
        </div>
      </div>
      <BucketManager />
    </div>
  )
}
