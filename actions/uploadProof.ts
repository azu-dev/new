'use server'

import { createServiceClient } from '@/lib/supabaseServer'
import { PROOF_BUCKET } from '@/lib/constants'
import { today } from '@/lib/utils'

const MAX_FILE_SIZE = 2 * 1024 * 1024 // 2 MB

export async function uploadProof(userId: string, file: File): Promise<string> {
    if (file.size > MAX_FILE_SIZE) {
        throw new Error('File too large. Maximum size is 2 MB.')
    }

    const supabase = createServiceClient()
    const ext = file.name.split('.').pop() ?? 'jpg'
    const path = `${userId}/${today()}_proof.${ext}`

    const { error } = await supabase.storage
        .from(PROOF_BUCKET)
        .upload(path, file, { upsert: true })
    if (error) throw new Error(`Upload failed: ${error.message}`)

    const { data } = supabase.storage.from(PROOF_BUCKET).getPublicUrl(path)
    return data.publicUrl
}
