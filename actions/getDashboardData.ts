'use server'

import { createServerClient } from '@/lib/supabaseServer'
import { today } from '@/lib/utils'

export async function getDashboardData(userId: string) {
    const supabase = createServerClient()

    // User profile
    const { data: user, error: userErr } = await supabase
        .from('users')
        .select('id, name, email, rating, current_streak, username')
        .eq('id', userId)
        .single()
    if (userErr) throw new Error(userErr.message)

    // Today's entry
    const { data: todayEntry } = await supabase
        .from('entries')
        .select('id, discipline_score, screen_time_minutes, self_rating, proof_url')
        .eq('user_id', userId)
        .eq('date', today())
        .maybeSingle()

    // User's pods with member count
    const { data: podMembers } = await supabase
        .from('pod_members')
        .select('pod_id, pods(id, name, invite_code)')
        .eq('user_id', userId)

    const pods = (podMembers ?? []).map((pm: any) => pm.pods).filter(Boolean)

    // Entries for activity graph (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29)
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0]

    const { data: entries } = await supabase
        .from('entries')
        .select('id, date, discipline_score, screen_time_minutes, self_rating, proof_url, user_id, created_at')
        .eq('user_id', userId)
        .gte('date', thirtyDaysAgoStr)
        .order('date', { ascending: true })

    const { data: firstEntry } = await supabase
        .from('entries')
        .select('date')
        .eq('user_id', userId)
        .order('date', { ascending: true })
        .limit(1)
        .maybeSingle()

    const firstEntryDate = firstEntry?.date ?? null
    const recordedDays =
        firstEntryDate && Number.isFinite(new Date(firstEntryDate).getTime())
            ? Math.max(1, Math.round((Date.now() - new Date(firstEntryDate).getTime()) / (1000 * 60 * 60 * 24)))
            : 0

    return {
        user,
        todayEntry: todayEntry ?? null,
        pods,
        entries: entries ?? [],
        recordedDays,
        timelineStart: firstEntryDate,
    }
}
