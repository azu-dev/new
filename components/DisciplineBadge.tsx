interface DisciplineBadgeProps {
    score: number
}

export default function DisciplineBadge({ score }: DisciplineBadgeProps) {
    const ratingTier =
        score >= 90
            ? { label: 'Legendary', accent: 'text-amber-300 border-amber-300/40 bg-amber-500/10' }
            : score >= 75
                ? { label: 'Strong', accent: 'text-emerald-300 border-emerald-300/40 bg-emerald-500/10' }
                : score >= 60
                    ? { label: 'Solid', accent: 'text-sky-300 border-sky-300/40 bg-sky-500/10' }
                    : score >= 40
                        ? { label: 'Moderate', accent: 'text-orange-300 border-orange-300/40 bg-orange-500/10' }
                        : { label: 'Weak', accent: 'text-rose-300 border-rose-300/40 bg-rose-500/10' }

    return (
        <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] ${ratingTier.accent}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {ratingTier.label} · {Math.round(score)}
        </span>
    )
}
