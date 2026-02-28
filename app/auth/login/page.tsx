'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabaseClient'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [sent, setSent] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const supabase = createClient()

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        })
        if (error) setError(error.message)
        else setSent(true)
        setLoading(false)
    }

    return (
        <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4">
            <div className="w-full max-w-sm">
                <div className="card-base space-y-6">
                    <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Access</p>
                        <h2 className="text-2xl font-bold text-white">Access your record</h2>
                        <p className="text-sm text-muted">We&apos;ll email a link to continue your record where you left off.</p>
                    </div>

                    {sent ? (
                        <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                            <p>
                                ✔ Check your inbox — a magic link is on its way to <strong>{email}</strong>
                            </p>
                        </div>
                    ) : (
                        <form onSubmit={handleLogin} className="space-y-4">
                            <div className="space-y-2">
                                <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-subtle">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="w-full rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-4 py-2.5 text-sm text-white placeholder:text-subtle focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/40"
                                />
                            </div>

                            {error && <p className="text-sm text-rose-300">{error}</p>}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full rounded-2xl bg-gradient-to-r from-indigo-500/90 to-violet-500/90 py-2.5 text-sm font-semibold uppercase tracking-[0.3em] text-white transition duration-150 ease-out disabled:opacity-60"
                            >
                                {loading ? 'Sending…' : 'Send access link'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    )
}
