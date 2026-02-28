import { clamp } from '@/lib/utils'
import type { DbPeerReview } from '@/types/db'

export type ConfidenceLevel = 'low' | 'medium' | 'high'

export function confidenceToWeight(level: ConfidenceLevel | null | undefined): number {
    if (!level) return 1
    switch (level) {
        case 'low':
            return 0.5
        case 'high':
            return 1.5
        case 'medium':
        default:
            return 1
    }
}

export interface PeerSignalStats {
    reviewCount: number
    effectiveCount: number
    averageScore: number
    weightedPeerSignal: number
    peerBonus: number
}

/**
 * Compute weighted peer signal for a single entry.
 *
 * Formula:
 *   weighted_peer_signal = avg(score) * log(effective_count + 1)
 *   peer_bonus = min(weighted_peer_signal, 10)
 *
 * Confidence acts as a multiplicative weight on both score and count:
 *   Low = 0.5x, Medium = 1x, High = 1.5x
 */
export function calculatePeerSignal(reviews: Pick<DbPeerReview, 'score' | 'confidence'>[]): PeerSignalStats {
    if (reviews.length === 0) {
        return {
            reviewCount: 0,
            effectiveCount: 0,
            averageScore: 0,
            weightedPeerSignal: 0,
            peerBonus: 0,
        }
    }

    let weightedSum = 0
    let weightTotal = 0

    for (const review of reviews) {
        const weight = review.confidence ?? 1
        weightedSum += review.score * weight
        weightTotal += weight
    }

    if (weightTotal <= 0) {
        return {
            reviewCount: reviews.length,
            effectiveCount: 0,
            averageScore: 0,
            weightedPeerSignal: 0,
            peerBonus: 0,
        }
    }

    const avgScore = weightedSum / weightTotal
    const effectiveCount = weightTotal
    const weightedPeerSignal = avgScore * Math.log(effectiveCount + 1)
    const peerBonus = clamp(weightedPeerSignal, 0, 10)

    return {
        reviewCount: reviews.length,
        effectiveCount,
        averageScore: avgScore,
        weightedPeerSignal,
        peerBonus,
    }
}

