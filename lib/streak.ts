import { STREAK_THRESHOLD } from '@/lib/constants'

/**
 * Update streak based on today's discipline score.
 * Score >= 60 → increment streak; else reset to 0.
 */
export function updateStreak(currentStreak: number, disciplineScore: number): number {
    return disciplineScore >= STREAK_THRESHOLD ? currentStreak + 1 : 0
}
