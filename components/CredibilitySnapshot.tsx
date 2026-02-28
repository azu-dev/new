'use client'

import { useRef } from 'react'

interface Props {
  rating: number
  streak: number
  lastFiveDates: string[]
}

export default function CredibilitySnapshot({ rating, streak, lastFiveDates }: Props) {
  const downloading = useRef(false)

  const downloadPng = async () => {
    if (downloading.current) return
    downloading.current = true
    try {
      const canvas = document.createElement('canvas')
      const width = 800, height = 1000
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!

      // Background
      ctx.fillStyle = '#0b0e1a'
      ctx.fillRect(0, 0, width, height)

      // Title
      ctx.fillStyle = '#ffffff'
      ctx.font = '700 48px Inter, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Credibility Snapshot', width / 2, 120)

      // Rating
      ctx.font = '700 120px Inter, system-ui, sans-serif'
      ctx.fillText(String(Math.round(rating)), width / 2, 260)
      ctx.font = '600 18px Inter, system-ui, sans-serif'
      ctx.fillStyle = 'rgba(255,255,255,0.65)'
      ctx.fillText('Credibility rating', width / 2, 290)

      // Streak
      ctx.fillStyle = '#ffffff'
      ctx.font = '700 54px Inter, system-ui, sans-serif'
      ctx.fillText(`${streak} days`, width / 2, 380)
      ctx.font = '600 18px Inter, system-ui, sans-serif'
      ctx.fillStyle = 'rgba(255,255,255,0.65)'
      ctx.fillText('Active streak', width / 2, 410)

      // Last five days
      ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
      ctx.fillStyle = '#ffffff'
      const yStart = 520
      ctx.fillText('Last five sealed days', width / 2, yStart)
      ctx.fillStyle = 'rgba(255,255,255,0.8)'
      lastFiveDates.slice(0, 5).forEach((d, i) => {
        ctx.fillText(d, width / 2, yStart + 34 * (i + 1))
      })

      // Footer
      ctx.font = '600 16px Inter, system-ui, sans-serif'
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.fillText('Built quietly. Visible forever.', width / 2, height - 80)

      // Download
      const link = document.createElement('a')
      link.download = 'credibility-snapshot.png'
      link.href = canvas.toDataURL('image/png')
      link.click()
    } finally {
      downloading.current = false
    }
  }

  return (
    <button
      type="button"
      onClick={downloadPng}
      className="rounded-2xl border border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-subtle hover:border-white/20"
      title="Export snapshot"
    >
      Export snapshot
    </button>
  )
}
