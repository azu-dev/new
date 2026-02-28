'use client'

import { useRouter, useSearchParams } from 'next/navigation'

export default function LedgerToggle() {
  const router = useRouter()
  const params = useSearchParams()
  const view = (params?.get('view') as 'timeline' | 'ledger') ?? 'timeline'

  const setView = (next: 'timeline' | 'ledger') => {
    const sp = new URLSearchParams(params?.toString() ?? '')
    if (next === 'timeline') sp.delete('view')
    else sp.set('view', next)
    router.replace(`?${sp.toString()}`, { scroll: false })
  }

  const base =
    'px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.3em] rounded-2xl border transition-colors duration-150 ease-out'
  const off =
    'border-white/10 text-subtle hover:border-white/20'
  const on =
    'border-white/25 text-white'

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => setView('timeline')}
        className={`${base} ${view !== 'ledger' ? on : off}`}
        aria-pressed={view !== 'ledger'}
      >
        Timeline
      </button>
      <button
        type="button"
        onClick={() => setView('ledger')}
        className={`${base} ${view === 'ledger' ? on : off}`}
        aria-pressed={view === 'ledger'}
      >
        Ledger
      </button>
    </div>
  )
}
