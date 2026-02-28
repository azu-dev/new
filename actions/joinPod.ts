'use server'

import { createServiceClient } from '@/lib/supabaseServer'

export async function joinPod(userId: string, inviteCode: string) {
    const supabase = createServiceClient()

    const { data: pod, error: podErr } = await supabase
        .from('pods')
        .select('*')
        .eq('invite_code', inviteCode.toUpperCase())
        .single()
    if (podErr || !pod) throw new Error('Invalid invite code')

    // Check if already a member
    const { data: existing } = await supabase
        .from('pod_members')
        .select('user_id')
        .eq('user_id', userId)
        .eq('pod_id', pod.id)
        .maybeSingle()
    if (existing) return { pod, alreadyMember: true }

    const { error: memberErr } = await supabase
        .from('pod_members')
        .insert({ user_id: userId, pod_id: pod.id })
    if (memberErr) throw new Error(memberErr.message)

    return { pod, alreadyMember: false }
}
