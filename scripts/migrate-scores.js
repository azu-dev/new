#!/usr/bin/env node

/**
 * MIGRATION SCRIPT - Robust Node.js Version
 *
 * This is a corrected JavaScript migration with better .env parsing.
 *
 * Run with:
 * node scripts/migrate-scores.js
 */

const path = require('path')
const fs = require('fs')

// Robust .env parser
function loadEnv() {
    const envPath = path.join(process.cwd(), '.env.local')
    if (!fs.existsSync(envPath)) {
        console.error('❌ .env.local not found at:', envPath)
        process.exit(1)
    }

    const envContent = fs.readFileSync(envPath, 'utf-8')
    const lines = envContent.split('\n')

    console.log(`📖 Reading .env.local (${lines.length} lines)...`)

    lines.forEach((line, idx) => {
        // Skip empty lines and comments
        if (!line.trim() || line.trim().startsWith('#')) return

        // Split on first = only
        const eqIdx = line.indexOf('=')
        if (eqIdx === -1) return

        const key = line.substring(0, eqIdx).trim()
        let value = line.substring(eqIdx + 1).trim()

        // Remove surrounding quotes if present
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1)
        }

        // Only set if not already in process.env
        if (!process.env[key]) {
            process.env[key] = value
        }
    })

    console.log(`✅ Environment loaded`)
}

loadEnv()

// Verify credentials
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

console.log()
console.log('🔐 Checking credentials:')
console.log(`   NEXT_PUBLIC_SUPABASE_URL: ${supabaseUrl ? '✓ ' + supabaseUrl.substring(0, 40) + '...' : '✗ Missing'}`)
console.log(`   SUPABASE_SERVICE_ROLE_KEY: ${supabaseKey ? '✓ ' + supabaseKey.substring(0, 20) + '...' : '✗ Missing'}`)
console.log()

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Missing Supabase credentials')
    process.exit(1)
}

// Create Supabase client
const { createClient } = require('@supabase/supabase-js')
const supabase = createClient(supabaseUrl, supabaseKey)

// Scoring logic
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value))
}

const MAX_CONSISTENCY_SCORE = 100
const CORE_MAX = 85
const PEER_MAX = 100
const PEER_BONUS_WEIGHT = 0.15
const PEER_SCORE_DEFAULT = 70
const K_FACTOR = 1.2
const BASELINE = 70
const MIN_RATING = 800

function calculateCoreScore(inputs) {
    const { self_rating, current_streak, screen_time_minutes, rolling_avg_screen_time } = inputs

    const proof_score = self_rating * 20
    const consistency_score = clamp(current_streak * 10, 0, MAX_CONSISTENCY_SCORE)

    let screen_score
    if (rolling_avg_screen_time <= 0) {
        screen_score = 50
    } else {
        const deviation = screen_time_minutes - rolling_avg_screen_time
        const deviation_pct = (deviation / rolling_avg_screen_time) * 100
        screen_score = clamp(100 - deviation_pct, 0, 100)
    }

    const coreRaw = 0.4 * proof_score + 0.25 * consistency_score + 0.2 * screen_score
    return clamp(coreRaw, 0, CORE_MAX)
}

function calculatePeerScore(peerScore) {
    const score = peerScore ?? PEER_SCORE_DEFAULT
    return clamp(score, 0, PEER_MAX)
}

function computeDisciplineScore(inputs) {
    const {
        self_rating,
        current_streak,
        screen_time_minutes,
        rolling_avg_screen_time,
        peer_score,
    } = inputs

    const coreRaw = calculateCoreScore({
        self_rating,
        current_streak,
        screen_time_minutes,
        rolling_avg_screen_time,
    })

    const peerRaw = calculatePeerScore(peer_score)
    const coreNormalized = clamp(coreRaw / CORE_MAX, 0, 1)
    const peerNormalized = clamp(peerRaw / PEER_MAX, 0, 1)

    let finalNormalized = coreNormalized + peerNormalized * PEER_BONUS_WEIGHT
    finalNormalized = clamp(finalNormalized, 0, 1)

    const disciplineScore = finalNormalized * 100
    return clamp(Math.round(disciplineScore * 100) / 100, 0, 100)
}

function updateRating(currentRating, disciplineScore) {
    const delta = K_FACTOR * (disciplineScore - BASELINE)
    const newRating = Math.round(currentRating + delta)
    return Math.max(MIN_RATING, newRating)
}

// Main migration
async function executeMigration() {
    console.log('='.repeat(60))
    console.log('🚀 SCORING SYSTEM MIGRATION')
    console.log('='.repeat(60))
    console.log()
    console.log('⚠️  Recalculating ALL user ratings with new formula')
    console.log('    Old: proof×40% + consistency×25% + screen×20% + peer×15%')
    console.log('    New: (core norm) + (peer norm × 0.15)')
    console.log()

    const startTime = Date.now()
    const stats = {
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

    try {
        console.log('🔄 Connecting to Supabase...')
        console.log('📥 Fetching all users...')

        const { data: users, error: usersErr } = await supabase
            .from('users')
            .select('id, name, rating')

        if (usersErr) {
            throw new Error(`Failed to fetch users: ${usersErr.message}`)
        }

        if (!users || users.length === 0) {
            console.log('⚠️  No users found in database')
            return stats
        }

        stats.totalUsers = users.length
        console.log(`✅ Fetched ${users.length} users`)
        console.log()

        const ratingChanges = []
        let processedCount = 0

        for (const user of users) {
            try {
                processedCount++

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
                    continue
                }

                let recalculatedRating = 1000
                const screenTimeSamples = entries.slice(0, 7).map((e) => e.screen_time_minutes)
                let rollingAvgScreenTime =
                    screenTimeSamples.length > 0
                        ? screenTimeSamples.reduce((a, b) => a + b, 0) / screenTimeSamples.length
                        : 0

                for (let i = 0; i < entries.length; i++) {
                    const entry = entries[i]
                    const disciplineScore = computeDisciplineScore({
                        self_rating: entry.self_rating,
                        current_streak: i + 1,
                        screen_time_minutes: entry.screen_time_minutes,
                        rolling_avg_screen_time: rollingAvgScreenTime,
                    })

                    recalculatedRating = updateRating(recalculatedRating, disciplineScore)

                    const window = Math.min(i + 1, 7)
                    rollingAvgScreenTime =
                        (rollingAvgScreenTime * (window - 1) + entry.screen_time_minutes) /
                        window
                }

                const ratingChange = recalculatedRating - user.rating
                ratingChanges.push(ratingChange)

                if (ratingChange > 0) {
                    stats.increased++
                } else if (ratingChange < 0) {
                    stats.decreased++
                } else {
                    stats.unchanged++
                }

                const { error: updateErr } = await supabase
                    .from('users')
                    .update({ rating: recalculatedRating })
                    .eq('id', user.id)

                if (updateErr) {
                    stats.errors.push(`Failed to update user ${user.id}: ${updateErr.message}`)
                    continue
                }

                await supabase.from('rating_history').insert({
                    user_id: user.id,
                    rating: recalculatedRating,
                })

                stats.usersUpdated++
                stats.ratingsRecalculated++

                const direction = ratingChange > 0 ? '📈' : ratingChange < 0 ? '📉' : '→'
                console.log(
                    `[${processedCount}/${stats.totalUsers}] ${direction} ${user.name || user.email?.split('@')[0] || 'anonymous'}: ${user.rating} → ${recalculatedRating} (${ratingChange > 0 ? '+' : ''}${ratingChange})`
                )
            } catch (error) {
                stats.errors.push(`Error processing user ${user.id}: ${error.message}`)
            }
        }

        if (ratingChanges.length > 0) {
            stats.avgChange =
                Math.round((ratingChanges.reduce((a, b) => a + b, 0) / ratingChanges.length) * 100) /
                100
            stats.maxChange = Math.max(...ratingChanges)
            stats.minChange = Math.min(...ratingChanges)
        }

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
        console.log(`   Average change: ${stats.avgChange > 0 ? '+' : ''}${stats.avgChange} points`)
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
    } catch (error) {
        console.error('❌ Migration failed:', error.message)
        process.exit(1)
    }
}

executeMigration().then(() => process.exit(0)).catch(err => {
    console.error('❌ Fatal error:', err)
    process.exit(1)
})
