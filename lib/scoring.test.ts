/**
 * Scoring Test Utility
 * Verifies that the new scoring formula produces deterministic results
 * in the expected 0-100 range with proper peer weighting.
 *
 * Usage (in any Node environment):
 * npx ts-node lib/scoring.test.ts
 * or imported: import { testScoringFormula } from '@/lib/scoring.test'
 */

import {
    calculateCoreScore,
    calculatePeerScore,
    normalizeCoreScore,
    normalizePeerScore,
    computeNormalizedScore,
    computeDisciplineScore,
} from '@/lib/scoring'

interface TestCase {
    name: string
    inputs: {
        self_rating: number
        current_streak: number
        screen_time_minutes: number
        rolling_avg_screen_time: number
        peer_score?: number
    }
    expectedRange: [number, number]
}

export function testScoringFormula() {
    console.log('🧪 Testing New Scoring Formula\n')

    const testCases: TestCase[] = [
        {
            name: 'Perfect score (all maximums)',
            inputs: {
                self_rating: 5,
                current_streak: 10,
                screen_time_minutes: 0,
                rolling_avg_screen_time: 100,
                peer_score: 100,
            },
            expectedRange: [80, 100],
        },
        {
            name: 'Minimum score (all minimums)',
            inputs: {
                self_rating: 1,
                current_streak: 0,
                screen_time_minutes: 1000,
                rolling_avg_screen_time: 100,
                peer_score: 0,
            },
            expectedRange: [0, 30],
        },
        {
            name: 'Average score (baseline values)',
            inputs: {
                self_rating: 3,
                current_streak: 5,
                screen_time_minutes: 100,
                rolling_avg_screen_time: 100,
                peer_score: 70,
            },
            expectedRange: [50, 75],
        },
        {
            name: 'High core, low peer (peer bonus capped)',
            inputs: {
                self_rating: 5,
                current_streak: 10,
                screen_time_minutes: 50,
                rolling_avg_screen_time: 100,
                peer_score: 20,
            },
            expectedRange: [75, 95],
        },
        {
            name: 'Low core, high peer (peer cannot dominate)',
            inputs: {
                self_rating: 1,
                current_streak: 1,
                screen_time_minutes: 500,
                rolling_avg_screen_time: 100,
                peer_score: 100,
            },
            expectedRange: [20, 45],
        },
    ]

    let passed = 0
    let failed = 0

    testCases.forEach((testCase) => {
        const result = computeDisciplineScore(testCase.inputs)
        const [min, max] = testCase.expectedRange
        const isInRange = result >= min && result <= max

        console.log(`\n${isInRange ? '✅' : '❌'} ${testCase.name}`)
        console.log(`   Score: ${result.toFixed(2)} (expected ${min}-${max})`)
        console.log(`   inputs:`, JSON.stringify(testCase.inputs, null, 2))

        if (isInRange) {
            passed++
        } else {
            failed++
        }
    })

    console.log(`\n📊 Results: ${passed} passed, ${failed} failed out of ${testCases.length}`)

    // Test determinism
    console.log('\n🔄 Testing Determinism...')
    const inputs = {
        self_rating: 4,
        current_streak: 7,
        screen_time_minutes: 120,
        rolling_avg_screen_time: 100,
        peer_score: 75,
    }

    const result1 = computeDisciplineScore(inputs)
    const result2 = computeDisciplineScore(inputs)
    const result3 = computeDisciplineScore(inputs)

    if (result1 === result2 && result2 === result3) {
        console.log(`✅ Deterministic: ${result1} = ${result2} = ${result3}`)
    } else {
        console.log(`❌ Non-deterministic: ${result1} ≠ ${result2} ≠ ${result3}`)
    }

    // Test clamping
    console.log('\n📏 Testing Clamping...')
    const extremeInputs = {
        self_rating: 10, // Intentionally invalid
        current_streak: 1000,
        screen_time_minutes: -500, // Negative
        rolling_avg_screen_time: 0, // Edge case
        peer_score: 500, // Invalid
    }

    const extremeResult = computeDisciplineScore(extremeInputs)
    if (extremeResult >= 0 && extremeResult <= 100) {
        console.log(`✅ Properly clamped extreme inputs: ${extremeResult}`)
    } else {
        console.log(
            `❌ Failed to clamp: ${extremeResult} (should be 0-100)`
        )
    }

    console.log('\n✨ Scoring formula verification complete!')
}

// Run tests if executed directly
if (require.main === module) {
    testScoringFormula()
}
