import { createServiceClient } from '@/lib/supabaseServer'
import { clamp } from '@/lib/utils'
import type { DbTrustEdge } from '@/types/db'

interface TrustReviewContext {
    reviewerId: string
    targetUserId: string
    score: number
    confidenceWeight: number
}

/**
 * Incrementally updates the directional trust edge based on a single peer review.
 *
 * High, consistent scores with higher confidence gradually increase trust_weight.
 * Low scores nudge trust_weight down.
 */
export async function updateTrustEdgeForReview(ctx: TrustReviewContext): Promise<void> {
    const { reviewerId, targetUserId, score, confidenceWeight } = ctx
    if (!reviewerId || !targetUserId || reviewerId === targetUserId) return

    const supabase = createServiceClient()

    const { data: existing } = await supabase
        .from('trust_edges')
        .select('from_user, to_user, trust_weight')
        .eq('from_user', reviewerId)
        .eq('to_user', targetUserId)
        .maybeSingle<DbTrustEdge>()

    // Base delta is higher for strong positive scores, slightly negative for weak scores.
    let baseDelta = 0
    if (score >= 5) {
        baseDelta = 1.2
    } else if (score === 4) {
        baseDelta = 0.7
    } else if (score === 3) {
        baseDelta = 0.1
    } else if (score === 2) {
        baseDelta = -0.4
    } else {
        baseDelta = -0.8
    }

    const delta = baseDelta * confidenceWeight
    const current = existing?.trust_weight ?? 0
    const next = clamp(current + delta, 0, 100)

    await supabase.from('trust_edges').upsert({
        from_user: reviewerId,
        to_user: targetUserId,
        trust_weight: next,
        updated_at: new Date().toISOString(),
    })
}

/**
 * Applies exponential decay to all trust edges.
 * trust_weight *= 0.98 ** days_since_last_update
 *
 * Intended to be run periodically (e.g. daily cron or manual admin action).
 */
export async function decayTrustEdges(): Promise<void> {
    const supabase = createServiceClient()

    const { data: edges } = await supabase
        .from('trust_edges')
        .select('from_user, to_user, trust_weight, updated_at')
        .returns<DbTrustEdge[]>()

    if (!edges || edges.length === 0) return

    const now = new Date()

    const updates = edges.map((edge) => {
        const last = new Date(edge.updated_at)
        const diffMs = now.getTime() - last.getTime()
        const days = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)))
        if (days <= 0) return null

        const factor = Math.pow(0.98, days)
        const decayed = clamp(edge.trust_weight * factor, 0, 100)

        return {
            from_user: edge.from_user,
            to_user: edge.to_user,
            trust_weight: decayed,
            updated_at: now.toISOString(),
        }
    }).filter(Boolean) as DbTrustEdge[]

    if (updates.length > 0) {
        await supabase.from('trust_edges').upsert(updates)
    }
}

/**
 * Returns the count of credible peers who currently trust a user.
 * A "credible peer" is defined here as rating >= 1000 and trust_weight above a small threshold.
 */
export async function getTrustedByCount(userId: string): Promise<number> {
    if (!userId) return 0

    const supabase = createServiceClient()

    const { data, error } = await supabase
        .from('trust_edges')
        .select('from_user, trust_weight, users:from_user(rating)')
        .eq('to_user', userId)
        .gt('trust_weight', 1)

    if (error || !data) return 0

    const uniqueCredible = new Set<string>()
    for (const row of data as any[]) {
        const rating = row.users?.rating as number | undefined
        if (typeof rating === 'number' && rating >= 1000) {
            uniqueCredible.add(row.from_user)
        }
    }

    return uniqueCredible.size
}

