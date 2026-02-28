'use client'

import type { Entry } from '@/types/entry'

interface ActivityGraphProps {
    entries: Entry[]
}

export default function ActivityGraph({ entries }: ActivityGraphProps) {
    const today = new Date()
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29)

    const activityMap: Record<string, number> = {}
    for (let i = 0; i < 30; i++) {
        const date = new Date(thirtyDaysAgo)
        date.setDate(date.getDate() + i)
        const dateStr = date.toISOString().split('T')[0]
        activityMap[dateStr] = 0
    }

    entries.forEach((entry) => {
        if (activityMap.hasOwnProperty(entry.date)) {
            activityMap[entry.date] += 1
        }
    })

    const days = Object.entries(activityMap).map(([date, count]) => ({ date, count }))

    if (days.length === 0) return null

    const counts = days.map((day) => day.count)
    const maxCount = Math.max(...counts, 1)
    const width = 340
    const height = 150
    const padding = 18
    const chartWidth = width - padding * 2
    const chartHeight = height - padding * 2
    const segments = Math.max(days.length - 1, 1)

    const chartPoints = days.map((day, index) => {
        const ratio = day.count / maxCount
        return {
            x: padding + (chartWidth * index) / segments,
            y: padding + chartHeight - ratio * chartHeight,
            label: day.date,
            count: day.count,
        }
    })

    // Build contiguous segments of actual activity; days with 0 entries become visible gaps.
    const activeSegments: typeof chartPoints[] = []
    let currentSegment: typeof chartPoints = []

    for (const point of chartPoints) {
        if (point.count > 0) {
            currentSegment.push(point)
        } else if (currentSegment.length > 0) {
            activeSegments.push(currentSegment)
            currentSegment = []
        }
    }
    if (currentSegment.length > 0) {
        activeSegments.push(currentSegment)
    }

    const gridYs = [0, 0.5, 1].map((ratio) => padding + ratio * chartHeight)

    const todayCount = chartPoints[chartPoints.length - 1]?.count ?? 0

    return (
        <div className="card-base card-muted">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Last 30 Days</p>
                    <p className="text-sm text-muted">Consistency momentum</p>
                </div>
                <p className={`text-xs font-semibold uppercase tracking-[0.3em] ${todayCount > 0 ? 'text-emerald-300' : 'text-subtle'}`}>
                    {todayCount > 0 ? 'Submitted today' : 'Not yet'}
                </p>
            </div>
            <div className="mt-4 overflow-hidden rounded-2xl border border-white/5 bg-[rgba(255,255,255,0.03)] p-3">
                <svg viewBox={`0 0 ${width} ${height}`} className="w-full">
                    <defs>
                        <linearGradient id="activityArea" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="rgba(99,102,241,0.45)" />
                            <stop offset="100%" stopColor="rgba(99,102,241,0)" />
                        </linearGradient>
                    </defs>
                    {gridYs.map((y) => (
                        <line
                            key={y}
                            x1={padding}
                            x2={padding + chartWidth}
                            y1={y}
                            y2={y}
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth={1}
                        />
                    ))}
                    {activeSegments.map((segment, idx) => {
                        const spark = segment
                            .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`)
                            .join(' ')
                        const area = `${spark} L${segment[segment.length - 1].x},${padding + chartHeight} L${
                            segment[0].x
                        },${padding + chartHeight} Z`
                        return (
                            <g key={idx}>
                                <path d={area} fill="url(#activityArea)" opacity={0.8} />
                                <path
                                    d={spark}
                                    fill="none"
                                    stroke="rgba(124,58,237,0.9)"
                                    strokeWidth={3}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </g>
                        )
                    })}
                    {chartPoints.map((point) => (
                        <circle
                            key={point.label}
                            cx={point.x}
                            cy={point.y}
                            r={3}
                            fill={point.count > 0 ? 'rgba(124,58,237,1)' : 'rgba(148,163,184,0.9)'}
                            stroke="rgba(255,255,255,0.1)"
                            strokeWidth={1}
                        >
                            <title>
                                {point.count > 0
                                    ? `${point.label}: ${point.count} submission${point.count !== 1 ? 's' : ''}`
                                    : `${point.label}: No entry recorded`}
                            </title>
                        </circle>
                    ))}
                </svg>
            </div>
            <p className="mt-3 text-xs uppercase tracking-[0.3em] text-subtle">
                Peak {maxCount} submission{maxCount !== 1 ? 's' : ''}
            </p>
        </div>
    )
}
