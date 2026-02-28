'use server'

import { createServerClient } from '@/lib/supabaseServer'
import { redirect } from 'next/navigation'
import { today } from '@/lib/utils'
import { confidenceToWeight } from '@/lib/peerReviews'
import { updateTrustEdgeForReview } from '@/lib/trust'

export async function submitPeerReview(formData: FormData) {
    const supabase = createServerClient()
    const {
        data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
        throw new Error('Not authenticated')
    }

    const reviewerId = session.user.id
    const podId = formData.get('podId') as string | null
    const targetUserId = formData.get('targetUserId') as string | null
    const scoreRaw = formData.get('score') as string | null
    const confidenceLevel = (formData.get('confidence') as string | null) ?? 'medium'
    const entryDateRaw = (formData.get('entryDate') as string | null) ?? today()

    if (!podId || !targetUserId || !scoreRaw) {
        throw new Error('Missing review fields')
    }

    if (targetUserId === reviewerId) {
        throw new Error('Cannot review yourself')
    }

    const score = Number(scoreRaw)
    if (!Number.isFinite(score) || score < 1 || score > 5) {
        throw new Error('Score must be between 1 and 5')
    }

    const confidenceWeight = confidenceToWeight(confidenceLevel as any)

    // Ensure both reviewer and target are members of the pod
    const { data: membershipRows } = await supabase
        .from('pod_members')
        .select('user_id')
        .eq('pod_id', podId)
        .in('user_id', [reviewerId, targetUserId])

    const memberIds = new Set((membershipRows ?? []).map((m) => m.user_id as string))
    if (!memberIds.has(reviewerId) || !memberIds.has(targetUserId)) {
        throw new Error('Only pod members can review each other')
    }

    // Ensure target has an entry for the given date.
    // If not, fall back to the user's latest entry (timezone-safe).
    let effectiveEntryDate = entryDateRaw
    const { data: entry } = await supabase
        .from('entries')
        .select('id, date')
        .eq('user_id', targetUserId)
        .eq('date', entryDateRaw)
        .maybeSingle()

    if (!entry) {
        const { data: latest } = await supabase
            .from('entries')
            .select('date')
            .eq('user_id', targetUserId)
            .order('date', { ascending: false })
            .limit(1)
            .maybeSingle()

        if (!latest) {
            throw new Error('Target has no sealed entries to review')
        }

        effectiveEntryDate = latest.date
    }

    // Insert peer review (unique constraint enforces one-per-entry per reviewer)
    const { error: insertError } = await supabase.from('peer_reviews').insert({
        pod_id: podId,
        reviewer_user_id: reviewerId,
        target_user_id: targetUserId,
        entry_date: effectiveEntryDate,
        score,
        confidence: confidenceWeight,
    })

    if (insertError) {
        // Gracefully ignore duplicate reviews to avoid noisy errors in the UI.
        // Unique constraint violation (23505) means the reviewer has already submitted a signal.
        if ((insertError as any).code === '23505') {
            redirect(`/pods/${podId}?review=already-submitted`)
        }

        throw new Error(insertError.message || 'Peer review failed')
    }

    // Update trust edge in the background using service client
    await updateTrustEdgeForReview({
        reviewerId,
        targetUserId,
        score,
        confidenceWeight,
    })

    redirect(`/pods/${podId}?review=recorded`)
}

