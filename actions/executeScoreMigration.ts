'use server'

/**
 * MIGRATION ACTION: Recalculate All Historical Ratings
 *
 * This action executes the scoring migration immediately.
 * It recalculates all user ratings using the new bounded-peer formula.
 *
 * USAGE:
 * const result = await executeScoreMigration()
 *
 * OUTPUT:
 * {
 *   success: boolean
 *   totalUsers: number
 *   usersUpdated: number
 *   ratingsRecalculated: number
 *   avgRatingChange: number
 *   maxRatingChange: number
 *   summary: {
 *     increased: number (users whose rating went up)
 *     decreased: number (users whose rating went down)
 *     unchanged: number (users whose rating stayed same)
 *   }
 *   errors: string[]
 * }
 */

import { createServiceClient } from '@/lib/supabaseServer'
import { computeDisciplineScore } from '@/lib/scoring'
import { updateRating } from '@/lib/rating'

interface MigrationOutput {
    success: boolean
    totalUsers: number
    usersUpdated: number
    ratingsRecalculated: number
    avgRatingChange: number
    maxRatingChange: number
    minRatingChange: number
    summary: {
        increased: number
        decreased: number
        unchanged: number
    }
    errors: string[]
    timestamp: string
    executedAt: Date
}

export async function executeScoreMigration(): Promise<MigrationOutput> {
    const supabase = createServiceClient()
    const result: MigrationOutput = {
        success: false,
        totalUsers: 0,
        usersUpdated: 0,
        ratingsRecalculated: 0,
        avgRatingChange: 0,
        maxRatingChange: 0,
        minRatingChange: 0,
        summary: {
            increased: 0,
            decreased: 0,
            unchanged: 0,
        },
        errors: [],
        timestamp: new Date().toISOString(),
        executedAt: new Date(),
    }

    try {
        console.log('🔄 Starting scoring migration...')

        // Fetch all users
        const { data: users, error: usersErr } = await supabase
            .from('users')
            .select('id, name, rating')

        if (usersErr) throw new Error(`Failed to fetch users: ${usersErr.message}`)
        if (!users || users.length === 0) {
            result.errors.push('No users found')
            return result
        }

        result.totalUsers = users.length
        console.log(`📊 Processing ${users.length} users...`)

        const ratingChanges: number[] = []

        // Process each user
        for (const user of users) {
            try {
                // Fetch all entries for this user ordered by date
                const { data: entries, error: entriesErr } = await supabase
                    .from('entries')
                    .select('date, screen_time_minutes, self_rating')
                    .eq('user_id', user.id)
                    .order('date', { ascending: true })

                if (entriesErr) {
                    result.errors.push(
                        `Failed to fetch entries for user ${user.id}: ${entriesErr.message}`
                    )
                    continue
                }

                if (!entries || entries.length === 0) {
                    // User has no entries, skip
                    continue
                }

                // Recalculate rating from scratch using new formula
                let recalculatedRating = 1000 // Starting rating

                // Calculate rolling average screen time (initialize from first 7 entries)
                const screenTimeSamples = entries.slice(0, 7).map((e) => e.screen_time_minutes)
                let rollingAvgScreenTime =
                    screenTimeSamples.length > 0
                        ? screenTimeSamples.reduce((a, b) => a + b, 0) / screenTimeSamples.length
                        : 0

                // Track streak (simplified: consecutive entries)
                let currentStreak = 0

                // Process each entry chronologically to rebuild rating
                for (let i = 0; i < entries.length; i++) {
                    const entry = entries[i]

                    // Approximate streak (in real system, this tracks consecutive passing days)
                    currentStreak = i + 1

                    // Get discipline score using NEW formula
                    const disciplineScore = computeDisciplineScore({
                        self_rating: entry.self_rating,
                        current_streak: currentStreak,
                        screen_time_minutes: entry.screen_time_minutes,
                        rolling_avg_screen_time: rollingAvgScreenTime,
                    })

                    // Apply rating update
                    recalculatedRating = updateRating(recalculatedRating, disciplineScore)

                    // Update rolling average (7-day exponential smoothing)
                    const window = Math.min(i + 1, 7)
                    rollingAvgScreenTime =
                        (rollingAvgScreenTime * (window - 1) + entry.screen_time_minutes) /
                        window
                }

                // Calculate change
                const ratingChange = recalculatedRating - user.rating
                ratingChanges.push(ratingChange)

                // Track distribution
                if (ratingChange > 0) {
                    result.summary.increased++
                } else if (ratingChange < 0) {
                    result.summary.decreased++
                } else {
                    result.summary.unchanged++
                }

                // Update user with recalculated rating
                const { error: updateErr } = await supabase
                    .from('users')
                    .update({ rating: recalculatedRating })
                    .eq('id', user.id)

                if (updateErr) {
                    result.errors.push(
                        `Failed to update user ${user.id}: ${updateErr.message}`
                    )
                    continue
                }

                // Record this recalculation in rating_history
                const { error: histErr } = await supabase.from('rating_history').insert({
                    user_id: user.id,
                    rating: recalculatedRating,
                })

                if (histErr) {
                    result.errors.push(
                        `Failed to record history for user ${user.id}: ${histErr.message}`
                    )
                }

                result.usersUpdated++
                result.ratingsRecalculated++

                console.log(
                    `✅ ${user.name}: ${user.rating} → ${recalculatedRating} (${ratingChange > 0 ? '+' : ''}${ratingChange})`
                )
            } catch (error) {
                result.errors.push(`Error processing user ${user.id}: ${(error as Error).message}`)
            }
        }

        // Calculate statistics
        if (ratingChanges.length > 0) {
            result.avgRatingChange = Math.round(
                (ratingChanges.reduce((a, b) => a + b, 0) / ratingChanges.length) * 100
            ) / 100
            result.maxRatingChange = Math.max(...ratingChanges)
            result.minRatingChange = Math.min(...ratingChanges)
        }

        result.success = true

        console.log('✨ Migration complete!')
        console.log(`   Users updated: ${result.usersUpdated}`)
        console.log(`   Ratings increased: ${result.summary.increased}`)
        console.log(`   Ratings decreased: ${result.summary.decreased}`)
        console.log(`   Ratings unchanged: ${result.summary.unchanged}`)
        console.log(`   Average change: ${result.avgRatingChange}`)

        return result
    } catch (error) {
        result.success = false
        result.errors.push(`Migration failed: ${(error as Error).message}`)
        console.error('❌ Migration error:', error)
        return result
    }
}
