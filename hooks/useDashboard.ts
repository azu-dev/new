'use client'

import { useEffect, useState } from 'react'
import { getDashboardData } from '@/actions/getDashboardData'
import { useUser } from './useUser'

export function useDashboard() {
    const { user, loading: userLoading } = useUser()
    const [data, setData] = useState<Awaited<ReturnType<typeof getDashboardData>> | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!user) { setLoading(false); return }
        getDashboardData(user.id).then((d) => {
            setData(d)
            setLoading(false)
        })
    }, [user])

    return { data, loading: userLoading || loading }
}
