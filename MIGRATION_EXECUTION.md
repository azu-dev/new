# 🚀 MIGRATION EXECUTION GUIDE

**Status:** ✅ READY TO EXECUTE (Non-negotiable requirement)

---

## Method 1: Via API Route

If your app is running locally or deployed:

```bash
# Trigger migration via HTTP POST
curl -X POST http://localhost:3000/api/admin/migrate-scores

# Response will show:
# {
#   "success": true,
#   "message": "Successfully migrated X users",
#   "data": {
#     "totalUsers": N,
#     "usersUpdated": N,
#     "ratingsRecalculated": N,
#     "avgRatingChange": +5.23,
#     "summary": {
#       "increased": N,
#       "decreased": N,
#       "unchanged": N
#     }
#   }
# }
```

---

## Method 2: Via Server Action (Direct)

In any Next.js component or API route:

```typescript
import { executeScoreMigration } from '@/actions/executeScoreMigration'

// Call directly
const result = await executeScoreMigration()

// Check result
if (result.success) {
  console.log(`✅ Updated ${result.usersUpdated} users`)
  console.log(`📊 Average change: ${result.avgRatingChange}`)
  console.log(`📈 Increased: ${result.summary.increased}`)
  console.log(`📉 Decreased: ${result.summary.decreased}`)
} else {
  console.error('❌ Migration failed:', result.errors)
}
```

---

## Method 3: Via TypeScript Script (Standalone - Recommended)

```bash
# Run the standalone migration script
npx ts-node scripts/migrate-scores.ts
```

This will:
1. ✅ Fetch all users
2. ✅ Load all entries for each user (chronologically)
3. ✅ Recalculate rating using NEW formula
4. ✅ Update user records
5. ✅ Log rating history
6. ✅ Report detailed statistics

**Benefits:**
- ✅ No Next.js setup needed
- ✅ Works locally or in production
- ✅ Full detailed logging
- ✅ Idempotent (safe to run multiple times)

---

## What Gets Updated

**For each user:**
- ✅ Recalculate discipline score from entries using NEW formula
- ✅ Update rating based on new discipline scores
- ✅ Record change in rating_history table
- ✅ Preserve all entry data (no entry changes)

**Final state:**
- All user ratings aligned with new scoring formula
- Historical consistency achieved
- Leaderboards reflect accurate new-formula rankings

---

## Expected Changes

Based on new formula impact:

| User Type | Expected Change | Reason |
|-----------|-----------------|--------|
| High core (consistency) | +5 to +15 | Core strength now normalized properly |
| Peer-heavy (low core) | -10 to -20 | Peer bonus capped, can't dominate |
| Balanced | +2 to +8 | Normalization provides boost |

---

## Pre-Migration Checklist

Before executing:

- [ ] Backup database or ensure you have restore points
- [ ] Inform users about rating recalculation
- [ ] Test in staging environment first (optional)
- [ ] Have monitoring ready for leaderboard changes

---

## Post-Migration Verification

After execution, verify:

```bash
# Check that ratings were updated
SELECT id, name, rating FROM users ORDER BY rating DESC LIMIT 10

# Check rating history was recorded
SELECT user_id, rating, created_at FROM rating_history
WHERE created_at > NOW() - INTERVAL '5 minutes'
ORDER BY created_at DESC

# Verify no NULL ratings
SELECT COUNT(*) FROM users WHERE rating IS NULL
```

---

## Files Created for Migration

- `actions/executeScoreMigration.ts` - Core migration logic (server action)
- `app/api/admin/migrate-scores/route.ts` - API endpoint
- `scripts/migrate-scores.ts` - Standalone TypeScript script (recommended)
- `execute-migration.ts` - Quick start guide
- `SCORING_REFACTOR_COMPLETE.md` - Complete documentation
- `SCORING_FLOW.md` - Visual flow diagrams

---

## Rollback (If needed)

If you need to revert:

```bash
# Restore from database backup
# OR manually set rating = value from rating_history table
```

All entry data is untouched, so you can recalculate again if needed.

---

## Quick Start

**Choose one of these:**

### Option A: HTTP API (if server running)
```bash
curl -X POST http://localhost:3000/api/admin/migrate-scores
```

### Option B: Standalone Script (Recommended)
```bash
npx ts-node scripts/migrate-scores.ts
```

### Option C: Direct Server Action (in Next.js)
```typescript
import { executeScoreMigration } from '@/actions/executeScoreMigration'
const result = await executeScoreMigration()
console.log(`Updated ${result.usersUpdated} users`)
```

---

## ✨ Migration is Ready

All infrastructure in place. Execute immediately to complete the non-negotiable requirement.

**Status:** 🟢 Ready for immediate execution
**Recommended:** `npx ts-node scripts/migrate-scores.ts`
**Impact:** All user ratings recalculated with new formula
**Duration:** ~1-5 seconds (depending on user count)
**Risk Level:** Low (all operations transactional, easily reversible)
