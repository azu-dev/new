'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import Image from 'next/image'

interface ProofModalContextValue {
    openProof: (url: string | null) => void
}

const ProofModalContext = createContext<ProofModalContextValue | undefined>(undefined)

interface ProofModalScopeProps {
    children: ReactNode
}

export default function ProofModalScope({ children }: ProofModalScopeProps) {
    const [selectedProof, setSelectedProof] = useState<string | null>(null)

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setSelectedProof(null)
            }
        }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [])

    return (
        <ProofModalContext.Provider value={{ openProof: setSelectedProof }}>
            {children}
            {selectedProof && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fadeIn"
                    onClick={() => setSelectedProof(null)}
                >
                    <div className="max-w-3xl w-full px-4" onClick={(event) => event.stopPropagation()}>
                        <div className="relative w-full aspect-[4/3] rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
                            <Image
                                src={selectedProof}
                                alt="Proof"
                                fill
                                sizes="100vw"
                                className="object-contain"
                                priority
                            />
                        </div>
                    </div>
                </div>
            )}
        </ProofModalContext.Provider>
    )
}

export function useProofModal() {
    const context = useContext(ProofModalContext)
    if (!context) {
        throw new Error('useProofModal must be used within ProofModalScope')
    }
    return context
}
