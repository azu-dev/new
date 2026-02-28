interface RatingCardProps {
    rating: number
    recordedDays?: number
}

export default function RatingCard({ rating, recordedDays }: RatingCardProps) {
    const tier =
        rating >= 1200
            ? { label: 'Elite', color: 'text-amber-300', next: null }
            : rating >= 1000
                ? { label: 'Credible', color: 'text-green-300', next: 1200 }
                : rating >= 900
                    ? { label: 'Rising', color: 'text-sky-300', next: 1000 }
                    : { label: 'Starting', color: 'text-subtle', next: 900 }

    const pointsToNext = tier.next ? Math.max(0, tier.next - rating) : null
    const trendLabel = recordedDays
        ? recordedDays >= 365
            ? 'Built for the long run'
            : recordedDays >= 90
                ? 'Stabilizing'
                : 'Climbing'
        : 'Staying steady'
    const recordedLabel = recordedDays ? `Built over ${recordedDays} days` : 'Building credibility'

    return (
        <div className="card-base">
            <div className="flex flex-col gap-1 text-right">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Credibility Rating</p>
                <p className={`metric-number font-semibold ${tier.color} text-right`}>{rating}</p>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-muted">{tier.label}</p>
                {pointsToNext !== null && (
                    <p className="text-xs text-subtle">
                        {pointsToNext} points to the next credibility tier.
                    </p>
                )}
                <p className="text-xs text-subtle">{trendLabel}</p>
                <p className="text-xs text-muted">{recordedLabel}</p>
                <p className="text-xs text-muted">Reputation built in logs, not claims.</p>
            </div>
        </div>
    )
}
