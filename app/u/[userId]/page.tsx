export const dynamic = 'force-dynamic'

import { createServerClient } from '@/lib/supabaseServer'
import RatingCard from '@/components/RatingCard'
import StreakCard from '@/components/StreakCard'
import RatingChart from '@/components/RatingChart'
import ActivityGraph from '@/components/ActivityGraph'
import EntryProofList from '@/components/EntryProofList'
import PublicProfileProofGrid from '@/components/PublicProfileProofGrid'
import ProofModalScope from '@/components/ProofModalScope'
import LedgerToggle from '@/components/LedgerToggle'
import LedgerList from '@/components/LedgerList'
import CredibilitySnapshot from '@/components/CredibilitySnapshot'
import CredibilityTrajectory from '@/components/CredibilityTrajectory'
import { getTrustedByCount } from '@/lib/trust'
import { formatMonthYear } from '@/lib/utils'
import type { RatingHistory } from '@/types/rating'
import type { Entry } from '@/types/entry'

interface Props {
    params: { userId: string },
    searchParams?: { view?: string }
}

export default async function PublicProfilePage({ params, searchParams }: Props) {
    const supabase = createServerClient()

    const identifier = params.userId

    let user = null
    if (!identifier.includes('-')) {
        const { data: usernameUser } = await supabase
            .from('users')
            .select('id, name, rating, current_streak, username')
            .eq('username', identifier)
            .single()
        user = usernameUser
    }

    if (!user) {
        let userId = identifier
        if (identifier.length < 36) {
            const { data: allUsers } = await supabase
                .from('users')
                .select('id, name, rating, current_streak, username')
                .ilike('id', identifier + '%')
                .single()
            user = allUsers
        } else {
            const { data: uuidUser } = await supabase
                .from('users')
                .select('id, name, rating, current_streak, username')
                .eq('id', identifier)
                .single()
            user = uuidUser
        }
    }

    if (!user) {
        return (
            <div className="flex min-h-[calc(100vh-64px)] items-center justify-center">
                <p className="text-subtle">Profile not found.</p>
            </div>
        )
    }

    const { data: history } = await supabase
        .from('rating_history')
        .select('id, user_id, rating, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(60)

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29)
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0]

    const { data: activityEntries } = await supabase
        .from('entries')
        .select('id, date, discipline_score, self_rating, screen_time_minutes, proof_url, user_id, created_at')
        .eq('user_id', user.id)
        .gte('date', thirtyDaysAgoStr)
        .order('date', { ascending: true })

    const { data: recentEntries } = await supabase
        .from('entries')
        .select('id, date, discipline_score, self_rating, screen_time_minutes, proof_url, user_id, created_at')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(10)

    const { count: entryCount } = await supabase
        .from('entries')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)

    const { data: earliestEntry } = await supabase
        .from('entries')
        .select('date')
        .eq('user_id', user.id)
        .order('date', { ascending: true })
        .limit(1)
        .maybeSingle()

    const firstEntryDate = earliestEntry?.date ?? null
    const recordedDays =
        firstEntryDate && Number.isFinite(new Date(firstEntryDate).getTime())
            ? Math.max(1, Math.round((Date.now() - new Date(firstEntryDate).getTime()) / (1000 * 60 * 60 * 24)))
            : 0
    const monthsActive = recordedDays ? Math.max(1, Math.floor(recordedDays / 30)) : 0

    const { data: userPods } = await supabase
        .from('pod_members')
        .select('pod_id')
        .eq('user_id', user.id)

    const podIds = (userPods ?? []).map((row: any) => row.pod_id)

    let peerCount = 0
    if (podIds.length > 0) {
        const peerResult = await supabase
            .from('pod_members')
            .select('user_id', { count: 'exact', head: true })
            .in('pod_id', podIds)
            .neq('user_id', user.id)
        peerCount = Math.max(0, peerResult.count ?? 0)
    }

    const displayHistory =
        history && history.length > 0 ? [...history].reverse() as RatingHistory[] : []
    const recentActivity = recentEntries ?? []

    const trustedByCount = await getTrustedByCount(user.id)

    // Identity summary based on last 7 days
    const now = new Date()
    const sevenDaysAgo = new Date(now)
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0]
    const recent7 = (activityEntries ?? []).filter((e) => e.date >= sevenDaysAgoStr)
    const daysWithEntries = new Set(recent7.map((e) => e.date)).size

    let identityLine = ''
    if (daysWithEntries >= 5) {
        identityLine = `Consistent ${daysWithEntries} of last 7 days.`
    } else if (daysWithEntries >= 3) {
        identityLine = 'Momentum rising.'
    } else if (daysWithEntries > 0) {
        identityLine = 'Rebuilding consistency.'
    } else {
        identityLine = 'Early in the consistency journey.'
    }

    const view = searchParams?.view === 'ledger' ? 'ledger' : 'timeline'
    const hasPods = (userPods ?? []).length > 0

    return (
        <div className="mx-auto max-w-3xl px-4 py-10 section-stack">
            <section className="space-y-4 border-b border-white/5 pb-6">
                <div className="flex flex-wrap items-start gap-4">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/30 to-purple-500/20 text-3xl font-bold tracking-wide text-white">
                        {user.name?.charAt(0)?.toUpperCase() ?? '?'}
                    </div>
                    <div className="space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Public profile</p>
                        <h1 className="text-3xl font-bold text-white">{user.name}</h1>
                        <p className="text-sm text-muted">
                            {user.username ? `@${user.username}` : `/u/${user.id.slice(0, 6)}`}
                        </p>
                        <p className="text-sm text-subtle">{identityLine}</p>
                        {firstEntryDate && (
                            <p className="text-[11px] text-subtle">Public credibility ledger since {formatMonthYear(firstEntryDate)}</p>
                        )}
                        <p className="text-[11px] text-subtle">This record speaks when you’re not in the room.</p>
                        {daysWithEntries < 7 && (
                            <p className="text-[11px] text-muted">Silence is also recorded.</p>
                        )}
                        {user.current_streak >= 21 && (
                            <p className="text-[11px] text-muted">This didn’t happen loudly.</p>
                        )}
                        {displayHistory.length >= 2 && (() => {
                            const prev = displayHistory[displayHistory.length - 2]?.rating ?? null
                            const last = displayHistory[displayHistory.length - 1]?.rating ?? null
                            return last !== null && prev !== null && last < prev - 10
                        })() && (
                            <p className="text-[11px] text-muted">Every record remembers.</p>
                        )}
                        {trustedByCount > 0 && (
                            <p className="text-sm text-subtle">
                                Trusted by <span className="font-semibold text-white">{trustedByCount}</span> credible
                                peer{trustedByCount === 1 ? '' : 's'}.
                            </p>
                        )}
                        <div className="flex flex-wrap gap-3 text-xs uppercase tracking-[0.3em] text-muted">
                            {firstEntryDate && <p>Timeline started {formatMonthYear(firstEntryDate)}</p>}
                            <p>{entryCount} logs · {monthsActive} months active</p>
                            {monthsActive >= 12 && <p>This is how you compound.</p>}
                            <p>
                                {peerCount > 0
                                    ? `Recently reviewed by ${peerCount} peer${peerCount !== 1 ? 's' : ''}`
                                    : 'Peer review pending'}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 ml-auto">
                        <LedgerToggle />
                        {(entryCount ?? 0) >= 3 && (
                            <CredibilitySnapshot
                                rating={user.rating ?? 0}
                                streak={user.current_streak ?? 0}
                                lastFiveDates={(recentActivity ?? []).slice(0, 5).map((e) => e.date)}
                            />
                        )}
                    </div>
                </div>
            </section>

            <section>
                <div className="grid gap-4 sm:grid-cols-2">
                    <RatingCard rating={user.rating} recordedDays={recordedDays} />
                    <StreakCard streak={user.current_streak} />
                </div>
            </section>

            {view === 'timeline' && (
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Proof</p>
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Rating history</p>
                    </div>
                    {(recentActivity ?? []).length > 0 && (
                        <CredibilityTrajectory
                            currentRating={user.rating ?? 0}
                            recentScores={(recentActivity ?? []).slice(0, 7).map((e: any) => e.discipline_score).filter((n: any) => typeof n === 'number')}
                            days={30}
                        />
                    )}
                    {displayHistory.length > 0 && <RatingChart history={displayHistory} />}
                    {(activityEntries ?? []).length > 0 ? (
                        <ActivityGraph entries={(activityEntries ?? []) as Entry[]} />
                    ) : (
                        <div className="card-base card-muted">
                            <p className="text-sm text-subtle">Begin recording daily entries to build your consistency graph.</p>
                        </div>
                    )}
                </section>
            )}

            {view === 'ledger' && (
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Permanent record</p>
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Ledger mode</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-4 py-2 font-mono text-[12px] text-subtle">
                        <p>Entries cannot be edited. Only followed by better ones.</p>
                        <p>Reputation is built in logs, not claims.</p>
                    </div>
                    <LedgerList entries={(recentActivity.length > 0 ? recentActivity : (activityEntries ?? [])) as Entry[]} hasPodWitness={hasPods} />
                </section>
            )}

            {recentActivity.length > 0 ? (
                <ProofModalScope>
                    <section className="space-y-3">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Proof</p>
                        </div>
                        <EntryProofList entries={recentActivity.slice(0, 3)} className="space-y-3" />
                    </section>
                    <section className="space-y-3">
                        <PublicProfileProofGrid entries={recentActivity.slice(0, 3)} maxProofs={3} />
                    </section>
                </ProofModalScope>
            ) : (
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Proof</p>
                    </div>
                    <div className="card-base card-muted">
                        <p className="text-sm text-subtle">Begin recording daily entries to build your consistency graph.</p>
                    </div>
                </section>
            )}

        </div>
    )
}
