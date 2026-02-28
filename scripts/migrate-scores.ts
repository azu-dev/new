#!/usr/bin/env node

/**
 * STANDALONE SCORE MIGRATION SCRIPT
 *
 * This script recalculates all user ratings using the new scoring formula.
 * It works directly without Next.js context.
 *
 * USAGE:
 * npx ts-node scripts/migrate-scores.ts
 *
 * Prerequisites:
 * - Supabase environment variables in .env.local
 */

import { createServerClient as createSupabaseClient } from '../lib/supabaseServer.js'
import { computeDisciplineScore } from '../lib/scoring.js'
import { updateRating } from '../lib/rating.js'

interface MigrationStats {
    totalUsers: number
    usersUpdated: number
    ratingsRecalculated: number
    increased: number
    decreased: number
    unchanged: number
    avgChange: number
    maxChange: number
    minChange: number
    errors: string[]
}

async function executeMigration(): Promise<MigrationStats> {
    const stats: MigrationStats = {
        totalUsers: 0,
        usersUpdated: 0,
        ratingsRecalculated: 0,
        increased: 0,
        decreased: 0,
        unchanged: 0,
        avgChange: 0,
        maxChange: 0,
        minChange: 0,
        errors: [],
    }

    console.log('🔄 Initializing Supabase client...')
    const supabase = createSupabaseClient()

    try {
        // Fetch all users
        console.log('📥 Fetching all users...')
        const { data: users, error: usersErr } = await supabase
            .from('users')
            .select('id, name, rating')

        if (usersErr) {
            throw new Error(`Failed to fetch users: ${usersErr.message}`)
        }

        if (!users || users.length === 0) {
            console.log('⚠️  No users found')
            return stats
        }

        stats.totalUsers = users.length
        console.log(`✅ Fetched ${users.length} users`)
        console.log()

        const ratingChanges: number[] = []
        let processedCount = 0

        // Process each user
        for (const user of users) {
            try {
                processedCount++

                // Fetch all entries for this user
                const { data: entries, error: entriesErr } = await supabase
                    .from('entries')
                    .select('date, screen_time_minutes, self_rating')
                    .eq('user_id', user.id)
                    .order('date', { ascending: true })

                if (entriesErr) {
                    stats.errors.push(
                        `Failed to fetch entries for user ${user.id}: ${entriesErr.message}`
                    )
                    continue
                }

                if (!entries || entries.length === 0) {
                    // No entries, skip
                    continue
                }

                // Recalculate rating from scratch
                let recalculatedRating = 1000 // Starting rating

                // Initialize rolling average
                const screenTimeSamples = entries.slice(0, 7).map((e) => e.screen_time_minutes)
                let rollingAvgScreenTime =
                    screenTimeSamples.length > 0
                        ? screenTimeSamples.reduce((a, b) => a + b, 0) / screenTimeSamples.length
                        : 0

                // Process each entry
                for (let i = 0; i < entries.length; i++) {
                    const entry = entries[i]

                    // Calculate discipline score using NEW formula
                    const disciplineScore = computeDisciplineScore({
                        self_rating: entry.self_rating,
                        current_streak: i + 1, // Simplified streak
                        screen_time_minutes: entry.screen_time_minutes,
                        rolling_avg_screen_time: rollingAvgScreenTime,
                    })

                    // Update rating
                    recalculatedRating = updateRating(recalculatedRating, disciplineScore)

                    // Update rolling average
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
                    stats.increased++
                } else if (ratingChange < 0) {
                    stats.decreased++
                } else {
                    stats.unchanged++
                }

                // Update user rating
                const { error: updateErr } = await supabase
                    .from('users')
                    .update({ rating: recalculatedRating })
                    .eq('id', user.id)

                if (updateErr) {
                    stats.errors.push(`Failed to update user ${user.id}: ${updateErr.message}`)
                    continue
                }

                // Record in history
                await supabase.from('rating_history').insert({
                    user_id: user.id,
                    rating: recalculatedRating,
                })

                stats.usersUpdated++
                stats.ratingsRecalculated++

                // Progress indicator
                const direction = ratingChange > 0 ? '📈' : ratingChange < 0 ? '📉' : '→'
                console.log(
                    `[${processedCount}/${stats.totalUsers}] ${direction} ${user.name || 'anonymous'}: ${user.rating} → ${recalculatedRating} (${ratingChange > 0 ? '+' : ''}${ratingChange})`
                )
            } catch (error) {
                stats.errors.push(`Error processing user ${user.id}: ${(error as Error).message}`)
            }
        }

        // Calculate statistics
        if (ratingChanges.length > 0) {
            stats.avgChange = Math.round(
                (ratingChanges.reduce((a, b) => a + b, 0) / ratingChanges.length) * 100
            ) / 100
            stats.maxChange = Math.max(...ratingChanges)
            stats.minChange = Math.min(...ratingChanges)
        }
    } catch (error) {
        stats.errors.push(`Migration failed: ${(error as Error).message}`)
        throw error
    }

    return stats
}

async function main() {
    console.log('='.repeat(60))
    console.log('🚀 SCORING SYSTEM MIGRATION')
    console.log('='.repeat(60))
    console.log()
    console.log('⚠️  Recalculating ALL user ratings with new formula')
    console.log('    Old: proof×40% + consistency×25% + screen×20% + peer×15%')
    console.log('    New: (core norm) + (peer norm × 0.15)')
    console.log()

    const startTime = Date.now()

    try {
        const stats = await executeMigration()
        const duration = ((Date.now() - startTime) / 1000).toFixed(2)

        console.log()
        console.log('='.repeat(60))
        console.log('✅ MIGRATION COMPLETE')
        console.log('='.repeat(60))
        console.log()
        console.log('📊 RESULTS:')
        console.log(`   Total users: ${stats.totalUsers}`)
        console.log(`   Users updated: ${stats.usersUpdated}`)
        console.log(`   Ratings recalculated: ${stats.ratingsRecalculated}`)
        console.log()
        console.log('📈 CHANGES:')
        console.log(`   Increased: ${stats.increased}`)
        console.log(`   Decreased: ${stats.decreased}`)
        console.log(`   Unchanged: ${stats.unchanged}`)
        console.log()
        console.log('📊 STATISTICS:')
        console.log(
            `   Average change: ${stats.avgChange > 0 ? '+' : ''}${stats.avgChange} points`
        )
        console.log(`   Max increase: +${stats.maxChange} points`)
        console.log(`   Max decrease: ${stats.minChange} points`)
        console.log()
        console.log(`⏱️  Duration: ${duration}s`)
        console.log()

        if (stats.errors.length > 0) {
            console.log('⚠️  ERRORS:')
            stats.errors.forEach((err, i) => {
                console.log(`   ${i + 1}. ${err}`)
            })
            console.log()
        }

        console.log('✨ All user ratings now calculated with new formula!')
        console.log()
        process.exit(0)
    } catch (error) {
        console.error('❌ Migration failed:', error)
        process.exit(1)
    }
}

main()
