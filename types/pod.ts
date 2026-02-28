export interface Pod {
    id: string
    name: string
    invite_code: string
    created_at: string
    members?: PodMember[]
}

export interface PodMember {
    user_id: string
    pod_id: string
    joined_at: string
    user?: {
        name: string
        rating: number
        current_streak: number
    }
}

export interface PodLeaderboardRow {
    user_id: string
    joined_at: string
    rating: number
    current_streak: number
    rating_delta: number
    rank_delta: number
    username: string | null
    name: string | null
    latest_entry_date: string | null
    latest_discipline_score: number | null
    rank: number
}
