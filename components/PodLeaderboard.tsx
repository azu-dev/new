import type { PodLeaderboardRow } from '@/types/pod'

interface PodLeaderboardProps {
    rows: PodLeaderboardRow[]
    currentUserId: string | null
}

export default function PodLeaderboard({ rows, currentUserId }: PodLeaderboardProps) {
    if (rows.length === 0) {
        return null
    }

    return (
        <div className="space-y-3">
            {rows.map((row) => {
                const isSelf = currentUserId === row.user_id
                const shortId = `@${row.user_id.slice(0, 6)}`
                const primaryLabel = row.name ?? row.username ?? shortId
                const secondaryLabel = row.username ? `@${row.username}` : null
                const joinedDate = row.joined_at ? new Date(row.joined_at) : null
                const joinedLabel = joinedDate
                    ? joinedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                    : null
                const rankDelta = row.rank_delta
                const ratingDelta = row.rating_delta

                let movementLabel = 'Stable'
                let movementSymbol = '•'
                if (rankDelta > 0) {
                    movementLabel = `Rising by ${rankDelta}`
                    movementSymbol = '↑'
                } else if (rankDelta < 0) {
                    movementLabel = `Slip by ${Math.abs(rankDelta)}`
                    movementSymbol = '↓'
                }

                let credibilityDeltaLabel = 'Stable today'
                if (ratingDelta > 0) {
                    credibilityDeltaLabel = `+${ratingDelta} today`
                } else if (ratingDelta < 0) {
                    credibilityDeltaLabel = `${ratingDelta} today`
                }
                const rowClasses = [
                    'flex items-center justify-between rounded-2xl border px-4 py-3 transition duration-150 ease-out',
                    isSelf
                        ? 'border-indigo-400/60 bg-[rgba(79,70,229,0.15)] shadow-[0_0_30px_rgba(79,70,229,0.3)]'
                        : 'border-white/10 bg-[rgba(255,255,255,0.02)]',
                ].join(' ')

                return (
                    <div key={row.user_id} className={rowClasses}>
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-white">#{row.rank} {primaryLabel}</p>
                            {secondaryLabel && (
                                <p className="text-xs uppercase tracking-[0.2em] text-subtle">{secondaryLabel}</p>
                            )}
                            <p className="text-xs text-subtle">
                                {row.current_streak} day streak
                                {joinedLabel && <> · joined {joinedLabel}</>}
                            </p>
                            <p className="text-[11px] text-muted">
                                {movementSymbol} {movementLabel}
                            </p>
                        </div>
                        <div className="text-right space-y-1">
                            <p className="text-xs text-subtle">Credibility</p>
                            <p className="text-sm font-semibold text-white">{row.rating}</p>
                            <p className="text-[11px] text-muted">{credibilityDeltaLabel}</p>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
