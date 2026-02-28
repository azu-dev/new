'use client'

import { useEffect, useState } from 'react'

interface Props {
  entriesCount: number
  peerSignalsCount: number
}

export default function IdentityLockInNotice({ entriesCount, peerSignalsCount }: Props) {
  const [seen, setSeen] = useState<boolean>(true)
  const active = entriesCount >= 3 || peerSignalsCount > 0

  useEffect(() => {
    const k = 'identity_lock_seen'
    const v = typeof window !== 'undefined' ? window.localStorage.getItem(k) : '1'
    if (v !== '1') setSeen(false)
    if (active && v !== '1') {
      // mark as seen after first display
      window.localStorage.setItem(k, '1')
    }
  }, [active])

  if (!active) return null

  return (
    <div
      className={`rounded-2xl border px-4 py-2 ${
        seen ? 'border-white/10 text-subtle' : 'border-amber-400/30 text-amber-100 bg-amber-500/10'
      }`}
      role="status"
    >
      <p className="text-xs">
        Your public credibility record is now active. Every future gap will be visible.
      </p>
    </div>
  )
}
