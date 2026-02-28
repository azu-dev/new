import { createServiceClient } from '@/lib/supabaseServer'
import type { PodLeaderboardRow } from '@/types/pod'

interface RawPodMember {
    user_id: string
    pod_id: string
    joined_at: string
    user?:
        | {
              id: string
              username: string | null
              name: string | null
              email: string | null
              rating: number | null
              current_streak: number | null
          }
        | {
              id: string
              username: string | null
              name: string | null
              email: string | null
              rating: number | null
              current_streak: number | null
          }[]
}

interface EntryRecord {
    user_id: string
    date: string
    discipline_score: number | null
}

interface RatingHistoryRow {
    user_id: string
    rating: number
    created_at: string
}

export async function getPodLeaderboard(podId: string) {
    const supabase = createServiceClient()

    const { data: pod, error: podError } = await supabase
        .from('pods')
        .select('id, name, invite_code, created_at')
        .eq('id', podId)
        .single()

    if (podError || !pod) {
        return { pod: null, rows: [], memberCount: 0 }
    }

    const { data: memberData } = await supabase
        .from('pod_members')
        .select('user_id, pod_id, joined_at, user:users(id, username, name, email, rating, current_streak)')
        .eq('pod_id', podId)

    const members = (memberData ?? []) as RawPodMember[]
    const userIds = members.map((m) => m.user_id)

    let latestEntries: EntryRecord[] = []
    if (userIds.length > 0) {
        const { data: entryData } = await supabase
            .from('entries')
            .select('user_id, date, discipline_score')
            .in('user_id', userIds)
            .order('date', { ascending: false })
        latestEntries = entryData ?? []
    }

    const latestByUser = new Map<string, EntryRecord>()
    for (const entry of latestEntries) {
        if (!latestByUser.has(entry.user_id)) {
            latestByUser.set(entry.user_id, entry)
        }
    }

    // Rating movement: latest vs previous rating snapshot for each user
    const latestRatingByUser = new Map<string, number>()
    const previousRatingByUser = new Map<string, number>()

    if (userIds.length > 0) {
        const { data: historyData } = await supabase
            .from('rating_history')
            .select('user_id, rating, created_at')
            .in('user_id', userIds)
            .order('created_at', { ascending: false })

        const history = (historyData ?? []) as RatingHistoryRow[]

        for (const row of history) {
            const existingLatest = latestRatingByUser.get(row.user_id)
            if (existingLatest === undefined) {
                latestRatingByUser.set(row.user_id, row.rating)
            } else if (!previousRatingByUser.has(row.user_id)) {
                previousRatingByUser.set(row.user_id, row.rating)
            }
        }
    }

    const authUsersMap = new Map<string, { email: string | null; raw_user_meta_data: any; user_metadata: any }>()
    if (userIds.length > 0) {
        const { data: authUsers } = await supabase
            .from('auth.users')
            .select('id, email, raw_user_meta_data, user_metadata')
            .in('id', userIds)
        ;(authUsers ?? []).forEach((authUser: any) => {
            authUsersMap.set(authUser.id, {
                email: authUser.email,
                raw_user_meta_data: authUser.raw_user_meta_data ?? {},
                user_metadata: authUser.user_metadata ?? {},
            })
        })
    }

    const deriveUsernameFromAuth = (id: string) => {
        const authProfile = authUsersMap.get(id)
        if (!authProfile) return null
        const metadata = { ...authProfile.raw_user_meta_data, ...authProfile.user_metadata }
        return (
            metadata.username ??
            metadata.handle ??
            metadata.preferred_username ??
            metadata.login ??
            metadata.name ??
            (authProfile.email ? authProfile.email.split('@')[0] : null)
        )
    }

    const rows: PodLeaderboardRow[] = members.map((member) => {
        const user = Array.isArray(member.user) ? member.user[0] : member.user
        const latest = latestByUser.get(member.user_id)
        const derivedUsername =
            user?.username ||
            deriveUsernameFromAuth(member.user_id) ||
            (user?.email ? user.email.split('@')[0] : null) ||
            null

        const currentRating = Math.round(user?.rating ?? 0)
        const latestHistoryRating = latestRatingByUser.get(member.user_id)
        const previousHistoryRating = previousRatingByUser.get(member.user_id)

        const baseline = latestHistoryRating ?? currentRating
        const previousForDelta = previousHistoryRating ?? baseline
        const ratingDelta = baseline - previousForDelta

        return {
            user_id: member.user_id,
            joined_at: member.joined_at,
            rating: currentRating,
            current_streak: user?.current_streak ?? 0,
            rating_delta: ratingDelta,
            rank_delta: 0,
            username: derivedUsername,
            name: user?.name ?? null,
            latest_entry_date: latest?.date ?? null,
            latest_discipline_score: latest?.discipline_score ?? null,
            rank: 0,
        }
    })

    rows.sort((a, b) => {
        const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0)
        if (ratingDiff !== 0) return ratingDiff

        const streakDiff = (b.current_streak ?? 0) - (a.current_streak ?? 0)
        if (streakDiff !== 0) return streakDiff

        const aDate = a.latest_entry_date ? new Date(a.latest_entry_date) : new Date(0)
        const bDate = b.latest_entry_date ? new Date(b.latest_entry_date) : new Date(0)
        const dateDiff = bDate.getTime() - aDate.getTime()
        if (dateDiff !== 0) return dateDiff

        return a.user_id.localeCompare(b.user_id)
    })

    rows.forEach((row, index) => {
        row.rank = index + 1
    })

    // Previous rank snapshot based on prior rating to create movement indicators
    const previousRatingMap = new Map<string, number>()
    rows.forEach((row) => {
        const baseline = row.rating
        const latestHistoryRating = latestRatingByUser.get(row.user_id) ?? baseline
        const previousHistoryRating = previousRatingByUser.get(row.user_id)
        const previousRating = previousHistoryRating ?? latestHistoryRating
        previousRatingMap.set(row.user_id, previousRating)
    })

    const previousOrder = [...rows].sort((a, b) => {
        const aPrev = previousRatingMap.get(a.user_id) ?? 0
        const bPrev = previousRatingMap.get(b.user_id) ?? 0
        const diff = bPrev - aPrev
        if (diff !== 0) return diff
        return a.user_id.localeCompare(b.user_id)
    })

    const previousRankByUser = new Map<string, number>()
    previousOrder.forEach((row, index) => {
        previousRankByUser.set(row.user_id, index + 1)
    })

    rows.forEach((row) => {
        const previousRank = previousRankByUser.get(row.user_id)
        if (previousRank !== undefined) {
            row.rank_delta = previousRank - row.rank
        } else {
            row.rank_delta = 0
        }
    })

    return { pod, rows, memberCount: rows.length }
}
