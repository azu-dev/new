// ============================================================
// RATING / CREDIBILITY CONSTANTS
// ============================================================
export const BASELINE = 70
export const K_FACTOR = 1.2
export const MIN_RATING = 800
export const STREAK_THRESHOLD = 60

// ============================================================
// DISCIPLINE SCORE CONSTANTS (0-100 scale)
// ============================================================

// Component max values
export const MAX_CONSISTENCY_SCORE = 100

// Peer default (when no peer reviews available)
export const PEER_SCORE_DEFAULT = 70

// ============================================================
// NORMALIZED SCORING CONFIG (0-1 range)
// ============================================================

// Core score components:
// - proof: self_rating * 20, weighted at 40% → max 100
// - consistency: streak * 10 (capped 100), weighted at 25% → max 100
// - screen: deviation-based, weighted at 20% → max 100
// Total core weighting: 0.4 + 0.25 + 0.2 = 0.85
// So coreRaw max = 0.4*100 + 0.25*100 + 0.2*100 = 85
export const CORE_MAX = 85

// Peer score max
export const PEER_MAX = 100

// Peer bonus weight in final score
// finalScore = coreNormalized + (peerNormalized * PEER_BONUS_WEIGHT)
// Recommended range: 0.1-0.2
export const PEER_BONUS_WEIGHT = 0.15

// Display scale for converting normalized score back to 0-1000 range
export const DISPLAY_SCALE = 1000

// ============================================================
// STORAGE
// ============================================================
export const PROOF_BUCKET = 'bucket'
