export interface Entry {
    id: string
    user_id: string
    date: string
    screen_time_minutes: number
    proof_url: string | null
    self_rating: number
    discipline_score: number
    created_at: string
}
