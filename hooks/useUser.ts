'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabaseClient'
import type { User } from '@/types/user'

export function useUser() {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        supabase.auth.getSession().then(async ({ data: { session } }) => {
            if (!session) { setLoading(false); return }
            const { data } = await supabase
                .from('users')
                .select('*')
                .eq('id', session.user.id)
                .single()
            setUser(data)
            setLoading(false)
        })
    }, [])

    const signOut = () => supabase.auth.signOut()

    return { user, loading, signOut }
}
