'use server'

import { createServiceClient } from '@/lib/supabaseServer'
import { generateInviteCode } from '@/lib/utils'

export async function createPod(userId: string, podName: string) {
    const supabase = createServiceClient()
    const inviteCode = generateInviteCode(8)

    const { data: pod, error: podErr } = await supabase
        .from('pods')
        .insert({ name: podName, invite_code: inviteCode })
        .select()
        .single()
    if (podErr) throw new Error(podErr.message)

    const { error: memberErr } = await supabase
        .from('pod_members')
        .insert({ user_id: userId, pod_id: pod.id })
    if (memberErr) throw new Error(memberErr.message)

    return pod
}
