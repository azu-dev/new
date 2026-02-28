#!/usr/bin/env node

/**
 * SCORE MIGRATION - QUICK START GUIDE
 *
 * THREE OPTIONS TO EXECUTE THE MIGRATION:
 */

console.log('='.repeat(60))
console.log('🚀 SCORE MIGRATION - THREE OPTIONS')
console.log('='.repeat(60))
console.log()

console.log('OPTION 1: Standalone TypeScript Script (Recommended)')
console.log('─'.repeat(60))
console.log('✅ Works without Next.js')
console.log('✅ Can run anytime')
console.log('✅ No setup required')
console.log()
console.log('Command:')
console.log('  npx ts-node scripts/migrate-scores.ts')
console.log()

console.log('OPTION 2: Via API Route (if server running)')
console.log('─'.repeat(60))
console.log('✅ Runs in Next.js context')
console.log('✅ Integrated with deployed app')
console.log()
console.log('Command:')
console.log('  curl -X POST http://localhost:3000/api/admin/migrate-scores')
console.log()

console.log('OPTION 3: Direct Import (in Next.js context)')
console.log('─'.repeat(60))
console.log('✅ Integrates in existing app component')
console.log()
console.log('Code:')
console.log('  import { executeScoreMigration } from "@/actions/executeScoreMigration"')
console.log('  const result = await executeScoreMigration()')
console.log('  console.log(`Updated ${result.usersUpdated} users`)')
console.log()

console.log('='.repeat(60))
console.log()
console.log('🎯 RECOMMENDED: Option 1')
console.log()
console.log('  npx ts-node scripts/migrate-scores.ts')
console.log()
console.log('='.repeat(60))
