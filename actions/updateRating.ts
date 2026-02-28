'use server'

import { createServiceClient } from '@/lib/supabaseServer'
import { updateRating as computeNewRating } from '@/lib/rating'

export async function updateRating(userId: string, disciplineScore: number) {
    const supabase = createServiceClient()

    const { data: user, error } = await supabase
        .from('users')
        .select('rating')
        .eq('id', userId)
        .single()
    if (error) throw new Error(error.message)

    const newRating = computeNewRating(user.rating, disciplineScore)

    const { error: updateErr } = await supabase
        .from('users')
        .update({ rating: newRating })
        .eq('id', userId)
    if (updateErr) throw new Error(updateErr.message)

    await supabase.from('rating_history').insert({ user_id: userId, rating: newRating })

    return newRating
}
