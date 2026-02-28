'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useUser } from '@/hooks/useUser'

export default function Navbar() {
    const { user, loading, signOut } = useUser()
    const router = useRouter()

    const handleSignOut = async () => {
        await signOut()
        router.push('/')
        router.refresh()
    }

    return (
        <nav className="sticky top-0 z-50 w-full border-b border-white/5 bg-[rgba(3,4,12,0.9)] backdrop-blur-xl">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
                <Link href="/" className="flex flex-col items-start gap-1">
                    <span className="text-sm uppercase tracking-[0.4em] text-subtle">Discipline</span>
                    <span className="text-lg font-semibold text-white">Credibility OS</span>
                    <span className="text-[0.6rem] uppercase tracking-[0.4em] text-muted">
                        Personal credibility layer · A living credibility ledger · Your public consistency record
                    </span>
                </Link>

                {!loading && (
                    <div className="flex flex-wrap items-center gap-3">
                        {user ? (
                            <>
                                <Link
                                    href="/dashboard"
                                    className="text-sm font-medium text-muted tracking-wide transition-colors duration-150 ease-out hover:text-white"
                                >
                                    Dashboard
                                </Link>
                                <Link
                                    href="/pods"
                                    className="text-sm font-medium text-muted tracking-wide transition-colors duration-150 ease-out hover:text-white"
                                >
                                    Pods
                                </Link>
                                <Link
                                    href="/submit"
                                    className="rounded-2xl border border-white/10 px-4 py-1.5 text-sm font-semibold uppercase tracking-[0.3em] text-white transition duration-150 ease-out hover:border-white/40"
                                >
                                    Add log
                                </Link>
                                <button
                                    onClick={handleSignOut}
                                    className="rounded-2xl border border-white/10 px-4 py-1.5 text-sm font-semibold text-muted transition-colors duration-150 ease-out hover:text-white"
                                >
                                    Sign out
                                </button>
                            </>
                        ) : (
                            <Link
                                href="/auth/login"
                                className="rounded-2xl border border-white/10 px-4 py-1.5 text-sm font-semibold text-white transition duration-150 ease-out hover:border-white/40"
                            >
                                Sign in
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </nav>
    )
}
