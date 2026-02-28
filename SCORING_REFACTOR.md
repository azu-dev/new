# Scoring System Refactor — Implementation Guide

**Date:** 2026-02-26
**Status:** Core refactor complete + optional migration available
**Safety Level:** High — All changes are isolated to scoring logic, no auth/routing/UI changes

---

## 📋 Overview

This refactor changes the scoring model from equal component weighting to a **core-driven model with bounded peer bonus**.

### Old Formula (Equal Weighting)
```
disciplineScore = 0.4×proof + 0.25×consistency + 0.2×screen + 0.15×peer
```
All components equally scaled 0-100, combined with fixed weights.

### New Formula (Core + Bounded Bonus)
```
coreNormalized = (0.4×proof + 0.25×consistency + 0.2×screen) / 85
peerNormalized = peer / 100
finalNormalized = coreNormalized + (peerNormalized × 0.15)
finalNormalized = clamp(finalNormalized, 0, 1)
disciplineScore = finalNormalized × 100
```

**Key Benefit:** Peer score cannot dominate rankings. A high peer score can add bonus points, but core consistency still drives the overall score.

---

## 🏗️ Implementation Details

### 1. New Constants (`lib/constants.ts`)

```ts
// Core score maximum (from weighted components)
export const CORE_MAX = 85

// Peer score maximum
export const PEER_MAX = 100

// Peer bonus weight (can adjust 0.1-0.2)
export const PEER_BONUS_WEIGHT = 0.15

// Display scale (for future expansion)
export const DISPLAY_SCALE = 1000
```

### 2. Separated Functions (`lib/scoring.ts`)

**Step 1: Calculate raw components**
```ts
calculateCoreScore(inputs)       // Returns 0-85
calculatePeerScore(score?)       // Returns 0-100
```

**Step 2: Normalize to 0-1**
```ts
normalizeCoreScore(coreRaw)      // 0-85 → 0-1
normalizePeerScore(peerRaw)      // 0-100 → 0-1
```

**Step 3: Combine with bonus weight**
```ts
computeNormalizedScore(coreN, peerN)  // [0-1] + ([0-1] × 0.15) → [0-1]
```

**Step 4: Final discipline score**
```ts
computeDisciplineScore(inputs)    // Orchestrates above, returns 0-100
```

### 3. Integration Points

No changes needed in:
- `lib/rating.ts` — Takes discipline score as input (unchanged)
- `actions/submitEntry.ts` — Calls `computeDisciplineScore()` (unchanged signature)
- `actions/updateRating.ts` — Uses `updateRating()` function (unchanged)

The new formula is **automatically applied** on all new submissions.

---

## ✅ Safety Constraints

### Determinism
- All calculations use pure functions
- No randomness or external state
- Same input → same output, always
- Integer rounding at final step only

### Clamping
- All normalized values: 0-1
- All discipline scores: 0-100
- Extreme inputs cannot break the system

### Backward Compatibility
- Existing auth, routing, UI unchanged
- Existing `updateRating()` function unchanged
- `computeDisciplineScore()` signature compatible
- Only **scores change** going forward (no old data auto-modified)

---

## 📊 Score Distribution Impact

### Example Scenarios

**High Core + Low Peer** (consistent, limited peer support)
```
Old: 0.4×90 + 0.25×80 + 0.2×85 + 0.15×20 = 74.0
New: (36+20+17)/85 + (0.2×0.15) = 0.691 + 0.03 = 0.721 → 72.1
```
Result: Core dominates, peer doesn't rescue bad scores.

**Low Core + High Peer** (inconsistent, lots of peer reviews)
```
Old: 0.4×40 + 0.25×30 + 0.2×35 + 0.15×100 = 44.5
New: (16+7.5+7)/85 + (1.0×0.15) = 0.305 + 0.15 = 0.455 → 45.5
```
Result: Peer provides bonus (15 points) but can't overcome weak core.

**Balanced Profile** (good at everything)
```
Old: 0.4×80 + 0.25×75 + 0.2×80 + 0.15×75 = 77.5
New: (32+18.75+16)/85 + (0.75×0.15) = 0.677 + 0.1125 = 0.7895 → 78.95
```
Result: High performers see slight boost due to normalization.

---

## 🔄 Optional Migration (for consistency)

If you want existing user ratings recalculated with the new formula:

```ts
import { recalculateHistoricalRatings } from '@/lib/scoringMigration'

// 1. Preview changes (DRY RUN)
const preview = await recalculateHistoricalRatings(true)
console.log('Will affect', preview.preview?.length, 'users')
preview.preview?.slice(0, 3).forEach(p => {
    console.log(`${p.userName}: ${p.oldRating} → ${p.newRating} (${p.change > 0 ? '+' : ''}${p.change})`)
})

// 2. Apply (only if preview is acceptable)
const result = await recalculateHistoricalRatings(false)
console.log('Updated', result.applied?.usersUpdated, 'users')
```

**Notes:**
- Migration is **optional** — new submissions use new formula automatically
- Dry-run first to review expected changes
- Idempotent — safe to run multiple times
- Only recalculates, never incremental updates
- Preserves all entry data unchanged

---

## 🧪 Testing

A test utility is provided (`lib/scoring.test.ts`):

```ts
import { testScoringFormula } from '@/lib/scoring.test'

testScoringFormula()
// Validates:
// ✅ Output ranges (0-100)
// ✅ Determinism (same input → same output)
// ✅ Clamping (extreme inputs handled)
// ✅ Peer bonus bounded (low core + high peer still gives low score)
```

---

## 📝 Configuration (Adjustable)

All scoring constants are in `lib/constants.ts`:

```ts
// To increase peer influence (range: 0.1-0.25)
export const PEER_BONUS_WEIGHT = 0.20  // Higher = more peer impact

// To change what counts as "maximum core"
export const CORE_MAX = 85  // (currently: weighted sum of 3 components @ 85%)
```

**Recommendation:** Keep PEER_BONUS_WEIGHT between 0.1-0.2 for balance.

---

## ✨ Verification Checklist

After deployment, verify:

- [ ] New submissions receive discipline scores in 0-100 range
- [ ] Users with high core scores rank higher than peer-heavy users
- [ ] Peer scores still provide visible boost (+5-15 points)
- [ ] No crashes on extreme inputs
- [ ] `lib/scoring.test.ts` passes all checks
- [ ] Leaderboard rankings make intuitive sense
- [ ] Rating updates remain smooth (no gaps/jumps)

---

## 🚨 Rollback (if needed)

The old formula is **not deleted**, only superseded. To rollback:

1. In `lib/scoring.ts`, comment out `computeNormalizedScore()` call
2. Revert `computeDisciplineScore()` to simple weighted sum (see git history)
3. Redeploy

All data structures remain unchanged, so rollback is clean.

---

## 📚 Files Modified

| File | Changes |
|------|---------|
| `lib/constants.ts` | Added CORE_MAX, PEER_MAX, PEER_BONUS_WEIGHT, DISPLAY_SCALE |
| `lib/scoring.ts` | Refactored into separated functions + new formula |
| `lib/scoring.test.ts` | ✨ NEW — Test utility for verification |
| `lib/scoringMigration.ts` | ✨ NEW — Optional historical recalculation script |

### Files NOT Changed
- `lib/rating.ts` — Rating update logic (input/output unchanged)
- `actions/submitEntry.ts` — Submission logic (uses updated `computeDisciplineScore`)
- `app/**` — All UI/routing (no changes)
- Database schema — No changes

---

## 🎯 Success Criteria

✅ **All requirements met:**
1. Core drives most of the score
2. Peer adds bounded bonus only
3. No database changes
4. No UI/routing changes
5. Deterministic scoring
6. Backward compatible (new formula applies to new submissions)
7. Optional migration available for consistency
8. All calculations clamped and safe
