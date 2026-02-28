type StreakState = 'normal' | 'at_risk' | 'rebuilding'

interface StreakCardProps {
    streak: number
    state?: StreakState
}

export default function StreakCard({ streak, state = 'normal' }: StreakCardProps) {
    const isAtRisk = state === 'at_risk'
    const isRebuilding = state === 'rebuilding'

    const badgeLabel = isAtRisk ? 'Credibility cooling' : isRebuilding ? 'Rebuilding phase' : null
    const containerClasses = [
        'card-base',
        isAtRisk ? 'border-amber-400/40 bg-[rgba(250,204,21,0.05)]' : '',
        isRebuilding ? 'border-orange-400/30 bg-[rgba(248,171,120,0.04)]' : '',
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <div className={containerClasses}>
            <div className="flex flex-col gap-1">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Current Streak</p>
                <p className="metric-number font-semibold text-orange-300">{streak}</p>
                <p className="text-sm uppercase tracking-[0.3em] text-muted">
                    {streak === 1 ? 'DAY' : 'DAYS'} IN A ROW
                </p>
                {badgeLabel && (
                    <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-200">{badgeLabel}</p>
                )}
                <p className="text-sm text-subtle">
                    {isAtRisk
                        ? 'Today matters. A missed log cools visible credibility.'
                        : isRebuilding
                            ? 'You broke the chain recently. Each log now rebuilds visible discipline.'
                            : 'Consistency is a ledger, not flair.'}
                </p>
            </div>
        </div>
    )
}
