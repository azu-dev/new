import { createServerClient } from '@/lib/supabaseServer'
import { formatTimeAgo } from '@/lib/utils'
import { getPodLeaderboard } from '@/lib/pods'
import PodLeaderboard from '@/components/PodLeaderboard'
import { submitPeerReview } from '@/actions/submitPeerReview'

interface Props {
    params: { podId: string }
    searchParams?: { review?: string }
}

export default async function PodDetailPage({ params, searchParams }: Props) {
    const supabase = createServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    const currentUserId = session?.user.id ?? null

    const reviewerProfile =
        currentUserId &&
        (await supabase
            .from('users')
            .select('name, rating, current_streak, username')
            .eq('id', currentUserId)
            .maybeSingle())
            .data

    const { pod, rows, memberCount } = await getPodLeaderboard(params.podId)

    if (!pod) {
        return (
            <div className="flex min-h-[calc(100vh-64px)] items-center justify-center">
                <p className="text-subtle">Pod not found.</p>
            </div>
        )
    }

    const averageRating =
        memberCount > 0
            ? Math.round(rows.reduce((sum, row) => sum + row.rating, 0) / memberCount)
            : null

    const averageDelta =
        memberCount > 0
            ? Math.round(rows.reduce((sum, row) => sum + row.rating_delta, 0) / memberCount)
            : 0

    const now = new Date()
    const activeToday = rows.filter((row) => {
        if (!row.latest_entry_date) return false
        return now.getTime() - new Date(row.latest_entry_date).getTime() <= 1000 * 60 * 60 * 24
    }).length
    const latestSignalDate = rows
        .map((row) => row.latest_entry_date)
        .filter(Boolean)
        .map((date) => new Date(date!))
        .sort((a, b) => b.getTime() - a.getTime())[0]
    const latestSignalLabel = latestSignalDate ? formatTimeAgo(latestSignalDate.toISOString()) : null

    let podStatusLabel = 'Volatile pod'
    let podStatusClass =
        'rounded-full border border-yellow-400/30 bg-[rgba(250,204,21,0.06)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-yellow-200'

    if (averageDelta >= 2) {
        podStatusLabel = 'Ascending pod'
        podStatusClass =
            'rounded-full border border-emerald-400/30 bg-[rgba(16,185,129,0.06)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-emerald-200'
    } else if (averageDelta <= -2) {
        podStatusLabel = 'Cooling pod'
        podStatusClass =
            'rounded-full border border-rose-400/30 bg-[rgba(248,113,113,0.06)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-rose-200'
    }

    return (
        <div className="mx-auto max-w-3xl px-4 py-10 section-stack">
            <section className="space-y-3">
                <div className="flex flex-wrap items-center gap-4">
                    <h1 className="text-3xl font-bold text-white">{pod.name}</h1>
                    <span className="rounded-full border border-white/15 bg-[rgba(255,255,255,0.04)] px-3 py-1 text-xs font-semibold tracking-[0.3em] text-subtle font-mono">
                        {pod.invite_code}
                    </span>
                    <span className={podStatusClass}>{podStatusLabel}</span>
                </div>
                <div className="flex flex-wrap gap-4 text-sm">
                    <p className="text-sm font-semibold text-white">
                        {memberCount} member{memberCount !== 1 ? 's' : ''}
                    </p>
                    {averageRating && (
                        <p className="text-sm text-subtle">
                            Avg rating: <span className="text-white font-semibold">{averageRating}</span>
                        </p>
                    )}
                </div>
                <p className="text-sm text-muted">Pods keep each other accountable through shared entries and ratings.</p>
                <div className="flex flex-wrap gap-3 text-xs uppercase tracking-[0.3em] text-subtle">
                    <p>{activeToday > 0 ? `${activeToday} members active today` : 'No member signals today'}</p>
                    {latestSignalLabel && <p>Last signal {latestSignalLabel}</p>}
                </div>
            </section>

            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Leaderboard</p>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Real ranking</p>
                </div>
                {memberCount === 0 ? (
                    <div className="card-base card-muted space-y-2">
                        <p className="text-sm font-semibold text-white">You&apos;re the first member.</p>
                        <p className="text-sm text-subtle">
                            Invite peers with code <span className="font-mono text-white">{pod.invite_code}</span>.
                        </p>
                    </div>
                ) : (
                    <PodLeaderboard rows={rows} currentUserId={currentUserId} />
                )}
            </section>

            {memberCount > 1 && currentUserId && (
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Credibility review</p>
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Signal strength</p>
                    </div>
                    <div className="card-base card-muted space-y-3">
                        {reviewerProfile && (
                            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[rgba(0,0,0,0.2)] px-3 py-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500/40 to-purple-500/30 text-xs font-semibold text-white">
                                    {reviewerProfile.name?.charAt(0)?.toUpperCase() ?? '?'}
                                </div>
                                <div className="flex flex-col">
                                    <p className="text-xs font-semibold text-white">
                                        {reviewerProfile.name || 'Anonymous'}{' '}
                                        {reviewerProfile.username ? (
                                            <span className="text-[11px] text-subtle">@{reviewerProfile.username}</span>
                                        ) : null}
                                    </p>
                                    <p className="text-[11px] text-subtle">
                                        Credibility {reviewerProfile.rating} · {reviewerProfile.current_streak} day streak
                                    </p>
                                </div>
                            </div>
                        )}
                        <p className="text-xs text-subtle">Your signal carries weight.</p>
                        {searchParams?.review === 'recorded' && (
                            <p className="text-xs text-emerald-200">
                                Credibility review recorded. Your signal now contributes to this pod&apos;s trust graph.
                            </p>
                        )}
                        {searchParams?.review === 'already-submitted' && (
                            <p className="text-xs text-subtle">
                                You&apos;ve already submitted a signal for that entry. Reviews are intentionally rare.
                            </p>
                        )}
                        <p className="text-sm text-subtle">
                            Review a peer&apos;s latest entry with a calm, considered signal. One review per entry.
                        </p>
                        <form action={submitPeerReview} className="space-y-3">
                            <input type="hidden" name="podId" value={pod.id} />
                            <input type="hidden" name="entryDate" value={new Date().toISOString().split('T')[0]} />
                            <div className="space-y-2">
                                <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-subtle">
                                    Choose member
                                </label>
                                <select
                                    name="targetUserId"
                                    className="w-full rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                                    required
                                >
                                    <option value="" disabled selected>
                                        Select a member
                                    </option>
                                    {rows
                                        .filter((row) => row.user_id !== currentUserId)
                                        .map((row) => {
                                            const shortId = row.user_id.slice(0, 6)
                                            const label = row.name ?? row.username ?? `@${shortId}`
                                            return (
                                                <option key={row.user_id} value={row.user_id}>
                                                    {label}
                                                </option>
                                            )
                                        })}
                                </select>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-subtle">
                                        Signal (1–5)
                                    </label>
                                    <input
                                        type="number"
                                        name="score"
                                        min={1}
                                        max={5}
                                        required
                                        className="w-full rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">
                                        Confidence
                                    </p>
                                    <div className="flex flex-col gap-1 text-xs text-subtle">
                                        <label className="inline-flex items-center gap-2">
                                            <input type="radio" name="confidence" value="low" className="h-3 w-3" />
                                            <span>Low — tentative signal</span>
                                        </label>
                                        <label className="inline-flex items-center gap-2">
                                            <input
                                                type="radio"
                                                name="confidence"
                                                value="medium"
                                                defaultChecked
                                                className="h-3 w-3"
                                            />
                                            <span>Medium — solid read</span>
                                        </label>
                                        <label className="inline-flex items-center gap-2">
                                            <input type="radio" name="confidence" value="high" className="h-3 w-3" />
                                            <span>High — strong conviction</span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                            <button
                                type="submit"
                                className="w-full rounded-2xl border border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-white transition duration-150 ease-out hover:border-white/30"
                            >
                                Submit credibility review
                            </button>
                            <p className="text-[11px] text-muted">
                                Reviews are infrequent, serious signals — not likes. Signals are permanent.
                            </p>
                        </form>
                    </div>
                </section>
            )}
        </div>
    )
}
