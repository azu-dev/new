export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabaseServer'
import { getDashboardData } from '@/actions/getDashboardData'
import Link from 'next/link'
import RatingCard from '@/components/RatingCard'
import StreakCard from '@/components/StreakCard'
import DisciplineBadge from '@/components/DisciplineBadge'
import PodCard from '@/components/PodCard'
import ActivityGraph from '@/components/ActivityGraph'
import EntryProofList from '@/components/EntryProofList'
import ProofModalScope from '@/components/ProofModalScope'
import CredibilityTrajectory from '@/components/CredibilityTrajectory'
import IdentityLockInNotice from '@/components/IdentityLockInNotice'

export default async function DashboardPage() {
    const supabase = createServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) redirect('/auth/login')

    const { user, todayEntry, pods, entries, recordedDays } = await getDashboardData(session.user.id)
    const profileHandle = user.username || user.id.slice(0, 6)
    const recentEntries = [...entries].slice(-3).reverse()
    const hasEntries = entries.length > 0

    // Streak emotional state
    type StreakState = 'normal' | 'at_risk' | 'rebuilding'
    let streakState: StreakState = 'normal'

    const today = new Date()
    const lastEntry = entries.length > 0 ? entries[entries.length - 1] : null

    if (lastEntry) {
        const lastDate = new Date(lastEntry.date)
        const diffMs = today.getTime() - lastDate.getTime()
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

        if (user.current_streak === 0 && diffDays <= 3) {
            // Recently broke the chain → short rebuilding window
            streakState = 'rebuilding'
        } else if (user.current_streak > 0 && !todayEntry) {
            // Active streak but no log yet today → credibility feels at risk
            streakState = 'at_risk'
        }
    }

    // Peer signal count (for identity lock-in)
    const { count: peerSignalsCount } = await supabase
        .from('peer_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('target_user_id', user.id)

    // Recent average score for trajectory
    const recentScores = entries.slice(-7).map((e: any) => e.discipline_score).filter((n: any) => typeof n === 'number')

    return (
        <div className="mx-auto max-w-4xl px-4 py-10 section-stack">
            <section className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Identity</p>
                        <h1 className="text-2xl font-bold text-white">Welcome back, {user.name || 'Discipline seeker'}</h1>
                        <p className="text-sm text-muted">
                            <Link href={`/u/${profileHandle}`} className="text-indigo-400 hover:text-indigo-200">
                                View public profile →
                            </Link>
                        </p>
                        <p className="text-sm text-subtle">Your record updates in real time.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        {todayEntry ? (
                            <span className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-200">
                                ✔ Recorded today
                            </span>
                        ) : (
                            <Link
                                href="/submit"
                                className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-semibold uppercase tracking-[0.3em] text-white transition duration-150 ease-out hover:border-white/30"
                            >
                                Record today
                            </Link>
                        )}
                    </div>
                </div>
                <IdentityLockInNotice entriesCount={entries.length} peerSignalsCount={peerSignalsCount ?? 0} />
            </section>

            <section>
                <div className="grid gap-4 sm:grid-cols-2">
                    <RatingCard rating={user.rating} recordedDays={recordedDays} />
                    <StreakCard streak={user.current_streak} state={streakState} />
                </div>
            </section>

            {recentScores.length > 0 && (
                <section>
                    <CredibilityTrajectory currentRating={user.rating} recentScores={recentScores} days={30} />
                </section>
            )}

            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Proof</p>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Last 30 days</p>
                </div>
                {todayEntry ? (
                    <div className="card-base card-muted space-y-3">
                        <div className="flex flex-wrap items-center gap-4">
                            <DisciplineBadge score={todayEntry.discipline_score} />
                            <p className="text-sm text-subtle">
                                Self rating {todayEntry.self_rating}/5 · Screen time {todayEntry.screen_time_minutes} min
                            </p>
                        </div>
                        <p className="text-xs uppercase tracking-[0.3em] text-muted">Deterministic entry score</p>
                    </div>
                ) : (
                    <div className="card-base card-muted space-y-2">
                        <p className="text-sm font-semibold text-white">No entry yet today.</p>
                        <p className="text-sm text-subtle">Start submitting daily entries to build your consistency graph.</p>
                        <Link
                            href="/submit"
                            className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300 transition duration-150 ease-out hover:text-white"
                        >
                            Record now →
                        </Link>
                    </div>
                )}
                {hasEntries && <ActivityGraph entries={entries} />}
            </section>

            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Proof</p>
                    <Link
                        href="/submit"
                        className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300 transition duration-150 ease-out hover:text-white"
                    >
                        Record day →
                    </Link>
                </div>
                {recentEntries.length > 0 ? (
                    <ProofModalScope>
                        <EntryProofList entries={recentEntries} className="space-y-3" />
                    </ProofModalScope>
                ) : (
                    <p className="text-sm text-subtle">Begin recording daily entries to build your consistency graph.</p>
                )}
            </section>

            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">My pods</p>
                    <Link
                        href="/pods"
                        className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300 transition duration-150 ease-out hover:text-white"
                    >
                        Manage →
                    </Link>
                </div>
                {pods.length === 0 ? (
                    <div className="card-base card-muted space-y-2 text-left">
                        <p className="text-sm font-semibold text-white">No pods yet.</p>
                        <p className="text-sm text-subtle">Invite members to activate peer credibility.</p>
                        <Link
                            href="/pods"
                            className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300 transition duration-150 ease-out hover:text-white"
                        >
                            Join or create one →
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {pods.map((pod: any) => (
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
