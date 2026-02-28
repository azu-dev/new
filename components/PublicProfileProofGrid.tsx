'use client'

import { useProofModal } from '@/components/ProofModalScope'
import type { Entry } from '@/types/entry'
import Image from 'next/image'

interface PublicProfileProofGridProps {
    entries: Entry[]
    maxProofs?: number
}

export default function PublicProfileProofGrid({ entries, maxProofs = 3 }: PublicProfileProofGridProps) {
    const { openProof } = useProofModal()
    const proofs = entries.filter((entry) => entry.proof_url).slice(0, maxProofs)

    if (proofs.length === 0) {
        return null
    }

    return (
        <div className="space-y-2">
            <div className="text-xs uppercase tracking-[0.3em] text-subtle mb-3">Proof</div>
            <div className="flex flex-wrap gap-2">
                {proofs.map((entry) => (
                    <button
                        key={entry.id}
                        type="button"
                        onClick={() => entry.proof_url && openProof(entry.proof_url)}
                        className="h-12 w-12 overflow-hidden rounded-xl border border-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
                    >
                        <Image
                            src={entry.proof_url ?? ''}
                            alt="Proof"
                            width={48}
                            height={48}
                            className="h-12 w-12 cursor-zoom-in object-cover transition duration-200 ease-out hover:scale-105 hover:shadow-[0_0_20px_rgba(139,92,246,0.3)]"
                        />
                    </button>
                ))}
            </div>
        </div>
    )
}
