'use server'

import { createServiceClient } from '@/lib/supabaseServer'
import { computeDisciplineScore } from '@/lib/scoring'
import { updateStreak } from '@/lib/streak'
import { updateRating } from '@/lib/rating'
import { today } from '@/lib/utils'
import { PROOF_BUCKET } from '@/lib/constants'
import { revalidatePath } from 'next/cache'

export async function submitEntry(prevState: any, formData: FormData) {
    try {
        const supabase = createServiceClient()
        const dateStr = today()

        // 🔹 Extract values from FormData
        const userId = formData.get('userId') as string
        const selfRating = Number(formData.get('selfRating'))
        const screenTimeMinutes = Number(formData.get('screenTimeMinutes'))
        const proofFile = formData.get('proofFile') as File | null

        if (!userId) throw new Error('Missing userId')

        // 1️⃣ Upload proof image (if provided)
        let proofUrl: string | null = null

        if (proofFile && proofFile.size > 0) {
            const ext = proofFile.name.split('.').pop()
            const path = `${userId}/${dateStr}_proof.${ext}`

            const { error: uploadError } = await supabase.storage
                .from(PROOF_BUCKET)
                .upload(path, proofFile, { upsert: true })

            if (uploadError) throw new Error(`Proof upload failed: ${uploadError.message}`)

            const { data: urlData } = supabase.storage
                .from(PROOF_BUCKET)
                .getPublicUrl(path)

            proofUrl = urlData.publicUrl
        }

        // 2️⃣ Get current user data
        const { data: user, error: userErr } = await supabase
            .from('users')
            .select('rating, current_streak')
            .eq('id', userId)
            .single()

        if (userErr) throw new Error(userErr.message)

        // 3️⃣ Rolling average screen time
        const { data: recentEntries } = await supabase
            .from('entries')
            .select('screen_time_minutes')
            .eq('user_id', userId)
            .neq('date', dateStr)
            .order('date', { ascending: false })
            .limit(7)

        const rollingAvg =
            recentEntries && recentEntries.length > 0
                ? recentEntries.reduce((sum, e) => sum + e.screen_time_minutes, 0) / recentEntries.length
                : screenTimeMinutes

        // 4️⃣ Compute discipline score
        const disciplineScore = computeDisciplineScore({
            self_rating: selfRating,
            current_streak: user.current_streak,
            screen_time_minutes: screenTimeMinutes,
            rolling_avg_screen_time: rollingAvg,
        })

        // 5️⃣ Upsert entry
        const { error: entryErr } = await supabase.from('entries').upsert({
            user_id: userId,
            date: dateStr,
            screen_time_minutes: screenTimeMinutes,
            proof_url: proofUrl,
            self_rating: selfRating,
            discipline_score: disciplineScore,
        })

        if (entryErr) throw new Error(entryErr.message)

        // 6️⃣ Update streak
        const newStreak = updateStreak(user.current_streak, disciplineScore)

        // 7️⃣ Update rating
        const newRating = updateRating(user.rating, disciplineScore)

        // 8️⃣ Persist user updates
        const { error: updateErr } = await supabase
            .from('users')
            .update({ current_streak: newStreak, rating: newRating })
            .eq('id', userId)

        if (updateErr) throw new Error(updateErr.message)

        // 9️⃣ Rating history
        const { error: histErr } = await supabase.from('rating_history').insert({
            user_id: userId,
            rating: newRating,
        })

        if (histErr) throw new Error(histErr.message)

        revalidatePath('/dashboard')

        return { success: true }
    } catch (error) {
        return { error: (error as Error).message }
    }
}