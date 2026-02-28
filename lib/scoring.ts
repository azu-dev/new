import { clamp } from '@/lib/utils'
import {
    PEER_SCORE_DEFAULT,
    MAX_CONSISTENCY_SCORE,
    CORE_MAX,
    PEER_MAX,
    PEER_BONUS_WEIGHT,
} from '@/lib/constants'

interface ScoringInputs {
    self_rating: number           // 1–5
    current_streak: number        // consecutive passing days
    screen_time_minutes: number   // today's screen time
    rolling_avg_screen_time: number // average over last N days
    peer_score?: number           // optional peer review score (0-100), defaults to PEER_SCORE_DEFAULT
}

/**
 * Calculate raw core score from non-peer components.
 * Returns 0-85 (weighted combination of proof, consistency, screen).
 * This is the deterministic core of the discipline signal.
 */
export function calculateCoreScore(inputs: {
    self_rating: number
    current_streak: number
    screen_time_minutes: number
    rolling_avg_screen_time: number
}): number {
    const { self_rating, current_streak, screen_time_minutes, rolling_avg_screen_time } = inputs

    // proof_score: max 100 (self_rating 1–5 → 20–100)
    const proof_score = self_rating * 20

    // consistency_score: capped at 100
    const consistency_score = clamp(current_streak * 10, 0, MAX_CONSISTENCY_SCORE)

    // screen_score: lower screen time relative to rolling avg = higher score
    let screen_score: number
    if (rolling_avg_screen_time <= 0) {
        // No history — neutral score
        screen_score = 50
    } else {
        const deviation = screen_time_minutes - rolling_avg_screen_time
        const deviation_pct = (deviation / rolling_avg_screen_time) * 100
        screen_score = clamp(100 - deviation_pct, 0, 100)
    }

    // Weighted sum of core components (0.4 + 0.25 + 0.2 = 0.85 total weight)
    // Returns range 0-85
    const coreRaw = 0.4 * proof_score + 0.25 * consistency_score + 0.2 * screen_score

    return clamp(coreRaw, 0, CORE_MAX)
}

/**
 * Calculate peer score component.
 * Returns 0-100 (currently static, MVP has no peer reviews).
 */
export function calculatePeerScore(peerScore?: number): number {
    const score = peerScore ?? PEER_SCORE_DEFAULT
    return clamp(score, 0, PEER_MAX)
}

/**
 * Normalize core score to 0-1 range.
 */
export function normalizeCoreScore(coreRaw: number): number {
    return clamp(coreRaw / CORE_MAX, 0, 1)
}

/**
 * Normalize peer score to 0-1 range.
 */
export function normalizePeerScore(peerRaw: number): number {
    return clamp(peerRaw / PEER_MAX, 0, 1)
}

/**
 * Compute final normalized score with peer as bounded bonus.
 * Core drives the score, peer adds a capped bonus on top.
 * Returns 0-1 (normalized score).
 */
export function computeNormalizedScore(
    coreNormalized: number,
    peerNormalized: number
): number {
    // Apply peer as additive bonus with weight cap
    let finalScore = coreNormalized + peerNormalized * PEER_BONUS_WEIGHT

    // Clamp to 0-1 range
    return clamp(finalScore, 0, 1)
}

/**
 * Compute deterministic discipline score (0–100).
 * NEW FORMULA: Core drives score, peer provides bounded bonus.
 * This replaces the old equal-weighting approach.
 */
export function computeDisciplineScore(inputs: ScoringInputs): number {
    const {
        self_rating,
        current_streak,
        screen_time_minutes,
        rolling_avg_screen_time,
        peer_score,
    } = inputs

    // 1. Calculate raw core score (0-85)
    const coreRaw = calculateCoreScore({
        self_rating,
        current_streak,
        screen_time_minutes,
        rolling_avg_screen_time,
    })

    // 2. Calculate raw peer score (0-100)
    const peerRaw = calculatePeerScore(peer_score)

    // 3. Normalize both to 0-1 range
    const coreNormalized = normalizeCoreScore(coreRaw)
    const peerNormalized = normalizePeerScore(peerRaw)

    // 4. Combine: core + (peer × weight)
    const finalNormalized = computeNormalizedScore(coreNormalized, peerNormalized)

    // 5. Convert back to 0-100 discipline score
    const disciplineScore = finalNormalized * 100

    return clamp(Math.round(disciplineScore * 100) / 100, 0, 100)
}
