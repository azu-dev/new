'use client'

import { useState, useEffect } from 'react'
import { useUser } from '@/hooks/useUser'
import { createPod } from '@/actions/createPod'
import { joinPod } from '@/actions/joinPod'
import { createClient } from '@/lib/supabaseClient'
import PodCard from '@/components/PodCard'
import Link from 'next/link'
import type { Pod } from '@/types/pod'

export default function PodsPage() {
    const { user } = useUser()
    const [pods, setPods] = useState<Pod[]>([])
    const [createName, setCreateName] = useState('')
    const [joinCode, setJoinCode] = useState('')
    const [msg, setMsg] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const supabase = createClient()

    useEffect(() => {
        if (!user) return
        supabase
            .from('pod_members')
            .select('pod_id, pods(*)')
            .eq('user_id', user.id)
            .then(({ data }) => {
                setPods((data ?? []).map((d: any) => d.pods).filter(Boolean))
            })
    }, [user])

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!user || !createName.trim()) return
        setLoading(true)
        try {
            const pod = await createPod(user.id, createName.trim())
            setPods((prev) => [...prev, pod])
            setCreateName('')
            setMsg(`Pod "${pod.name}" created! Invite code: ${pod.invite_code}`)
        } catch (err: any) {
            setMsg(err.message)
        }
        setLoading(false)
    }

    const handleJoin = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!user || !joinCode.trim()) return
        setLoading(true)
        try {
            const { pod, alreadyMember } = await joinPod(user.id, joinCode.trim())
            if (!alreadyMember) setPods((prev) => [...prev, pod])
            setJoinCode('')
            setMsg(alreadyMember ? 'Already a member.' : `Joined "${pod.name}"!`)
        } catch (err: any) {
            setMsg(err.message)
        }
        setLoading(false)
    }

    return (
        <div className="mx-auto max-w-4xl px-4 py-10 section-stack">
            <section className="space-y-2 border-b border-white/5 pb-4">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-white">Accountability Pods</h1>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Peer credibility</p>
                </div>
                <p className="text-sm text-subtle">
                    Create a private pod or join one. Signals are witnessed by your circle.
                </p>
            </section>

            <section className="grid gap-6 md:grid-cols-2">
                <div className="card-base card-muted space-y-3">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Create a pod</h2>
                    <form onSubmit={handleCreate} className="space-y-3">
                        <input
                            value={createName}
                            onChange={(e) => setCreateName(e.target.value)}
                            placeholder="Pod name"
                            className="w-full rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-4 py-2.5 text-sm text-white placeholder:text-subtle focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/40"
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-2xl bg-gradient-to-r from-indigo-500/90 to-fuchsia-500/90 py-2.5 text-sm font-semibold uppercase tracking-[0.3em] text-white transition duration-150 ease-out disabled:opacity-60"
                        >
                            Create pod
                        </button>
                    </form>
                </div>

                <div className="card-base card-muted space-y-3">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Join a pod</h2>
                    <form onSubmit={handleJoin} className="space-y-3">
                        <input
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value)}
                            placeholder="Invite code"
                            className="w-full rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-4 py-2.5 font-mono text-sm text-white placeholder:text-subtle focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/40 uppercase"
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-2xl bg-gradient-to-r from-violet-500/90 to-indigo-600/80 py-2.5 text-sm font-semibold uppercase tracking-[0.3em] text-white transition duration-150 ease-out disabled:opacity-60"
                        >
                            Join pod
                        </button>
                    </form>
                </div>
            </section>

            {msg && (
                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-sm text-indigo-200">
                    {msg}
                </div>
            )}

            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">My pods</h2>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Active groups</p>
                </div>
                {pods.length === 0 ? (
                    <div className="card-base card-muted space-y-2">
                        <p className="text-sm font-semibold text-white">No pods yet.</p>
                        <p className="text-sm text-subtle">Invite members to activate peer credibility.</p>
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {pods.map((pod) => (
                            <Link key={pod.id} href={`/pods/${pod.id}`} className="no-underline">
                                <PodCard pod={pod} />
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}
