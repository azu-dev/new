'use client'

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts'
import type { RatingHistory } from '@/types/rating'

interface RatingChartProps {
    history: RatingHistory[]
}

interface TooltipProps {
    active?: boolean
    payload?: Array<{
        value: number
        payload: {
            date: string
            dateTime: string
            rating: number
        }
    }>
}

function CustomTooltip({ active, payload }: TooltipProps) {
    if (active && payload && payload.length > 0) {
        const data = payload[0].payload
        return (
            <div className="rounded-lg border border-white/10 bg-[rgba(6,6,18,0.95)] px-3 py-2 text-sm text-subtle">
                <p className="text-xs uppercase tracking-[0.3em] text-muted">{data.dateTime}</p>
                <p className="text-lg font-semibold text-indigo-300">Rating · {data.rating}</p>
            </div>
        )
    }
    return null
}

export default function RatingChart({ history }: RatingChartProps) {
    // Deduplicate: keep only the latest entry for each day
    const latestByDay = new Map<string, { created_at: string; rating: number }>()

    history.forEach((h) => {
        const dateKey = new Date(h.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        const existing = latestByDay.get(dateKey)

        // Keep the entry with the latest timestamp
        if (!existing || new Date(h.created_at) > new Date(existing.created_at)) {
            latestByDay.set(dateKey, h)
        }
    })

    const data = Array.from(latestByDay.values()).map((h) => {
        const date = new Date(h.created_at)
        return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            dateTime: date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
            rating: h.rating,
        }
    })

    return (
        <div className="card-base">
            <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Rating history</p>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Latest 60 points</p>
            </div>
            <ResponsiveContainer width="100%" height={220}>
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="6 6" stroke="rgba(255,255,255,0.08)" vertical={false} />
                    <XAxis
                        dataKey="date"
                        tick={{ fill: '#c4c8ff', fontSize: 11 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                        tickLine={false}
                        padding={{ left: 10, right: 10 }}
                    />
                    <YAxis
                        tick={{ fill: '#c4c8ff', fontSize: 11 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                        tickLine={false}
                        domain={['auto', 'auto']}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(124,58,237,0.3)', strokeWidth: 2 }} />
                    <Line
                        type="monotone"
                        dataKey="rating"
                        stroke="#a78bfa"
                        strokeWidth={3}
                        dot={{ fill: '#a78bfa', r: 4 }}
                        activeDot={{ r: 6 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    )
}
