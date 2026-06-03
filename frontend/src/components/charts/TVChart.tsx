'use client'

import { useEffect, useRef, useState } from 'react'
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type HistogramData,
  ColorType,
  CrosshairMode,
  CandlestickSeries,
  HistogramSeries,
} from 'lightweight-charts'
import type { OHLCVBar } from '@/lib/api'

interface TVChartProps {
  symbol: string
  candles: OHLCVBar[]
  height?: number
}

export default function TVChart({ symbol, candles, height = 420 }: TVChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#080b14' },
        textColor: '#94a3b8',
        fontFamily: 'JetBrains Mono, monospace',
      },
      grid: {
        vertLines: { color: '#0f1923' },
        horzLines: { color: '#0f1923' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#00b4d8', labelBackgroundColor: '#00b4d8' },
        horzLine: { color: '#00b4d8', labelBackgroundColor: '#00b4d8' },
      },
      rightPriceScale: {
        borderColor: '#1e293b',
        scaleMargins: { top: 0.1, bottom: 0.2 },
      },
      timeScale: {
        borderColor: '#1e293b',
        timeVisible: true,
        secondsVisible: false,
      },
      width: containerRef.current.clientWidth,
      height,
    })

    // Candlestick series
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#00e676',
      downColor: '#ff1744',
      borderUpColor: '#00e676',
      borderDownColor: '#ff1744',
      wickUpColor: '#00e676',
      wickDownColor: '#ff1744',
    })

    // Volume histogram
    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#00b4d820',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    })
    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    })

    chartRef.current = chart
    candleSeriesRef.current = candleSeries
    volumeSeriesRef.current = volumeSeries

    // Resize observer
    const ro = new ResizeObserver((entries) => {
      if (entries[0]) {
        chart.applyOptions({ width: entries[0].contentRect.width })
      }
    })
    ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      chart.remove()
      chartRef.current = null
    }
  }, [height])

  // Update data when candles prop changes
  useEffect(() => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current || !candles.length) return

    const cdData: CandlestickData[] = candles.map((c) => ({
      time: c.time as unknown as CandlestickData['time'],
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }))

    const volData: HistogramData[] = candles.map((c) => ({
      time: c.time as unknown as HistogramData['time'],
      value: c.volume,
      color: c.close >= c.open ? '#00e67630' : '#ff174430',
    }))

    candleSeriesRef.current.setData(cdData)
    volumeSeriesRef.current.setData(volData)
    chartRef.current?.timeScale().fitContent()
  }, [candles])

  return (
    <div className="relative w-full">
      <div className="absolute top-3 left-4 z-10 text-sm font-mono text-cyan-400 font-semibold">
        {symbol}
      </div>
      <div ref={containerRef} className="w-full rounded-lg overflow-hidden" style={{ height }} />
    </div>
  )
}
