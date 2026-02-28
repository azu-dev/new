'use client'

import { useMemo } from 'react'
import { updateRating } from '@/lib/rating'

interface Props {
  currentRating: number
  recentScores: number[] // last N discipline scores (0-100)
  days: number
}

export default function CredibilityTrajectory({ currentRating, recentScores, days }: Props) {
  const projection = useMemo(() => {
    if (!recentScores || recentScores.length === 0) return currentRating
    const avg = recentScores.reduce((a, b) => a + b, 0) / recentScores.length
    let r = currentRating
    for (let i = 0; i < days; i++) r = updateRating(r, avg)
    return Math.round(r)
  }, [currentRating, recentScores, days])

  return (
    <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-4 py-3">
      <p className="text-xs uppercase tracking-[0.3em] text-subtle">Future self</p>
      <p className="text-sm text-white">At current pace: {days} days → <span className="font-semibold">{projection}</span> credibility</p>
      <p className="text-xs text-muted">Consistency compounds. So does drift.</p>
    </div>
  )
}
