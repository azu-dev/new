/**
 * OPTIONAL Migration Script: Recalculate Historical Ratings
 *
 * This script recomputes user ratings using the new scoring formula
 * based on existing entry data. It does NOT incrementally modify scores
 * but rather recalculates them from the raw components.
 *
 * SAFETY:
 * - Run in DRY-RUN mode first to preview changes
 * - Only applies when explicitly called
 * - Idempotent: safe to run multiple times
 * - Preserves all historical entries unchanged
 *
 * USAGE:
 * DRY RUN (preview only):
 *   const result = await recalculateHistoricalRatings(true)
 *   console.log(result.preview)
 *
 * APPLY CHANGES:
 *   const result = await recalculateHistoricalRatings(false)
 *   console.log(result.applied)
 */

import { createServiceClient } from '@/lib/supabaseServer'
import { computeDisciplineScore } from '@/lib/scoring'
import { updateRating } from '@/lib/rating'

interface MigrationResult {
    dryRun: boolean
    totalUsers: number
    totalEntriesProcessed: number
    preview?: Array<{
        userId: string
        userName: string
        oldRating: number
        newRating: number
        change: number
    }>
    applied?: {
        usersUpdated: number
        ratingsRecalculated: number
        errors: Array<{ userId: string; error: string }>
    }
    errors: string[]
}

export async function recalculateHistoricalRatings(
    dryRun: boolean = true
): Promise<MigrationResult> {
    const supabase = createServiceClient()
    const result: MigrationResult = {
        dryRun,
        totalUsers: 0,
        totalEntriesProcessed: 0,
        errors: [],
        preview: dryRun ? [] : undefined,
        applied: dryRun ? undefined : { usersUpdated: 0, ratingsRecalculated: 0, errors: [] },
    }

    try {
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

        // Process each user
        for (const user of users) {
            try {
                // Fetch all entries for this user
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

                result.totalEntriesProcessed += entries.length

                // Recalculate rating from scratch
                let recalculatedRating = 1000 // Starting rating

                // Calculate rolling average screen time from first 7 entries
                const screenTimeSamples = entries.slice(0, 7).map((e) => e.screen_time_minutes)
                const baselineScreenTime =
                    screenTimeSamples.length > 0
                        ? screenTimeSamples.reduce((a, b) => a + b, 0) / screenTimeSamples.length
                        : 0

                // Process each entry to update rating
                let rollingAvgScreenTime = baselineScreenTime
                let entryIndex = 0

                for (const entry of entries) {
                    // Estimate streak (simplified: count consecutive days with entries)
                    const daysUntilEntry = entryIndex
                    const streak = Math.min(daysUntilEntry, 100) // Cap at 100

                    // Calculate discipline score using new formula
                    const disciplineScore = computeDisciplineScore({
                        self_rating: entry.self_rating,
                        current_streak: streak,
                        screen_time_minutes: entry.screen_time_minutes,
                        rolling_avg_screen_time: rollingAvgScreenTime,
                    })

                    // Update rating using existing formula
                    recalculatedRating = updateRating(recalculatedRating, disciplineScore)

                    // Update rolling average
                    const prevAvg = rollingAvgScreenTime
                    rollingAvgScreenTime =
                        (prevAvg * Math.min(entryIndex, 7) + entry.screen_time_minutes) /
                        (Math.min(entryIndex + 1, 8))

                    entryIndex++
                }

                // Store result for preview or apply
                if (dryRun) {
                    result.preview!.push({
                        userId: user.id,
                        userName: user.name || 'anonymous',
                        oldRating: user.rating,
                        newRating: recalculatedRating,
                        change: recalculatedRating - user.rating,
                    })
                } else {
                    // Apply changes
                    const { error: updateErr } = await supabase
                        .from('users')
                        .update({ rating: recalculatedRating })
                        .eq('id', user.id)

                    if (updateErr) {
                        result.applied!.errors.push({
                            userId: user.id,
                            error: updateErr.message,
                        })
                    } else {
                        result.applied!.usersUpdated++

                        // Log this recalculation in rating_history
                        await supabase.from('rating_history').insert({
                            user_id: user.id,
                            rating: recalculatedRating,
                        })
                        result.applied!.ratingsRecalculated++
                    }
                }
            } catch (error) {
                result.errors.push(
                    `Error processing user ${user.id}: ${(error as Error).message}`
                )
            }
        }
    } catch (error) {
        result.errors.push(`Migration failed: ${(error as Error).message}`)
    }

    return result
}

/**
 * Example usage in a server action or API route:
 *
 * // 1. Preview changes
 * const preview = await recalculateHistoricalRatings(true)
 * console.log('Users affected:', preview.preview?.length)
 * console.log('Sample changes:', preview.preview?.slice(0, 5))
 *
 * // 2. After review, apply
 * const applied = await recalculateHistoricalRatings(false)
 * console.log('Applied to', applied.applied?.usersUpdated, 'users')
 * console.log('Errors:', applied.errors)
 */
