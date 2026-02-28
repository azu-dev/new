/**
 * API Route: Execute Score Migration
 * POST /api/admin/migrate-scores
 *
 * Recalculates all user ratings using the new scoring formula.
 * This is a one-time operation.
 *
 * RESPONSE:
 * {
 *   success: boolean
 *   totalUsers: number
 *   usersUpdated: number
 *   ratingsRecalculated: number
 *   avgRatingChange: number
 *   maxRatingChange: number
 *   summary: { increased, decreased, unchanged }
 *   errors: string[]
 * }
 */

import { NextRequest, NextResponse } from 'next/server'
import { executeScoreMigration } from '@/actions/executeScoreMigration'

export async function POST(request: NextRequest) {
    try {
        console.log('🚀 Migration endpoint called')

        // Execute the migration
        const result = await executeScoreMigration()

        // Return detailed results
        return NextResponse.json(
            {
                success: result.success,
                message: result.success
                    ? `Successfully migrated ${result.usersUpdated} users`
                    : 'Migration encountered errors',
                data: {
                    totalUsers: result.totalUsers,
                    usersUpdated: result.usersUpdated,
                    ratingsRecalculated: result.ratingsRecalculated,
                    avgRatingChange: result.avgRatingChange,
                    maxRatingChange: result.maxRatingChange,
                    minRatingChange: result.minRatingChange,
                    summary: result.summary,
                    timestamp: result.timestamp,
                },
                errors: result.errors,
            },
            { status: result.success ? 200 : 206 }
        )
    } catch (error) {
        console.error('❌ Migration endpoint error:', error)
        return NextResponse.json(
            {
                success: false,
                message: 'Migration failed',
                error: (error as Error).message,
            },
            { status: 500 }
        )
    }
}

export async function GET(request: NextRequest) {
    // Show migration endpoint info
    return NextResponse.json({
        endpoint: '/api/admin/migrate-scores',
        method: 'POST',
        description: 'Executes one-time score migration to recalculate all ratings',
        status: 'ready',
        notes: [
            'This is a non-blocking operation',
            'All historical entries are recalculated using new scoring formula',
            'User ratings updated with recalculated values',
            'Rating history logged for each change',
            'Expected to take 1-5 seconds depending on user count',
        ],
    })
}
