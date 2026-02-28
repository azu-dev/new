// Supabase database row types (mirrors schema.sql exactly)

export interface DbUser {
    id: string
    name: string
    email: string
    rating: number
    current_streak: number
    created_at: string
}

export interface DbPod {
    id: string
    name: string
    invite_code: string
    created_at: string
}

export interface DbPodMember {
    user_id: string
    pod_id: string
    joined_at: string
}

export interface DbEntry {
    id: string
    user_id: string
    date: string // ISO date string YYYY-MM-DD
    screen_time_minutes: number
    proof_url: string | null
    self_rating: number
    discipline_score: number
    created_at: string
}

export interface DbRatingHistory {
    id: string
    user_id: string
    rating: number
    created_at: string
}

export interface DbPeerReview {
    id: string
    pod_id: string
    reviewer_user_id: string
    target_user_id: string
    entry_date: string
    score: number
    confidence: number | null
    created_at: string
}

export interface DbTrustEdge {
    from_user: string
    to_user: string
    trust_weight: number
    updated_at: string
}

// Insert types (omit auto-generated fields)
export type InsertEntry = Omit<DbEntry, 'id' | 'created_at'>
export type InsertRatingHistory = Omit<DbRatingHistory, 'id' | 'created_at'>
export type InsertPod = Omit<DbPod, 'id' | 'created_at'>
