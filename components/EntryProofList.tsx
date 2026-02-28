'use client'

import DisciplineBadge from '@/components/DisciplineBadge'
import { useProofModal } from '@/components/ProofModalScope'
import { formatShortTimestamp } from '@/lib/utils'
import type { Entry } from '@/types/entry'
import Image from 'next/image'

interface EntryProofListProps {
    entries: Entry[]
    className?: string
}

export default function EntryProofList({ entries, className = '' }: EntryProofListProps) {
    const { openProof } = useProofModal()
    const today = new Date().toISOString().split('T')[0]

    if (entries.length === 0) {
        return null
    }

    return (
        <div className={className}>
            {entries.map((entry) => {
                const isToday = entry.date === today
                return (
                <div key={entry.id} className={`card-base card-muted flex items-center gap-3 ${isToday ? 'sealed-animate' : ''}`}>
                    <div className="flex-1">
                        <p className="text-sm font-medium text-white">{entry.date}</p>
                        <p className="text-xs text-subtle">
                            Screen time {entry.screen_time_minutes} min · Self {entry.self_rating}/5
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        {entry.proof_url && (
                            <button
                                type="button"
                                onClick={() => entry.proof_url && openProof(entry.proof_url)}
                                className="cursor-zoom-in"
                            >
                                <Image
                                    src={entry.proof_url}
                                    alt="Proof"
                                    width={40}
                                    height={40}
                                    className="h-10 w-10 rounded-xl object-cover border border-white/10 hover:scale-105 hover:shadow-[0_0_20px_rgba(139,92,246,0.25)] transition duration-200 ease-out"
                                />
                            </button>
                        )}
                        <DisciplineBadge score={entry.discipline_score} />
                    </div>
                    <p className="text-xs uppercase tracking-[0.3em] text-subtle">
                        Recorded {formatShortTimestamp(entry.date)}
                    </p>
                    <p className="text-xs text-muted">Permanent log · stamped</p>
                </div>
                )})}
        </div>
    )
}
