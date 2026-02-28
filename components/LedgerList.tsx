'use client'

import type { Entry } from '@/types/entry'

interface Props {
  entries: Entry[]
  hasPodWitness?: boolean
}

function formatDateTime(date: string | Date) {
  const d = typeof date === 'string' ? new Date(date) : date
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`
}

export default function LedgerList({ entries, hasPodWitness }: Props) {
  // Render reverse chronological, dense, monospaced lines
  const rows = [...entries].sort((a, b) => a.date.localeCompare(b.date)).reverse()

  return (
    <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] p-4">
      <div className="font-mono text-[12.5px] leading-6 tracking-wide">
        {rows.map((e) => {
          const ts = formatDateTime(e.created_at ?? e.date)
          const score = Math.round(e.discipline_score ?? 0)
          const proof = e.proof_url ? ' · Proof attached' : ''
          const witnessed = hasPodWitness ? ' · Witnessed by pod' : ''
          return (
            <div key={e.id} className="border-b border-white/5 py-2 last:border-b-0">
              <div className="text-white/90">{ts} — Entry sealed</div>
              <div className="text-subtle">Score: {score}{proof}{witnessed}</div>
            </div>
          )
        })}
        {rows.length === 0 && (
          <div className="text-subtle">No sealed entries yet.</div>
        )}
      </div>
    </div>
  )
}
