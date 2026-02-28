import { BASELINE, K_FACTOR, MIN_RATING } from '@/lib/constants'

/**
 * Update credibility rating based on discipline score.
 * delta = K * (score - baseline)
 * Returns integer rating, minimum MIN_RATING.
 */
export function updateRating(currentRating: number, disciplineScore: number): number {
    const delta = K_FACTOR * (disciplineScore - BASELINE)
    const newRating = Math.round(currentRating + delta)
    return Math.max(MIN_RATING, newRating)
}
