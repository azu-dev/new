/** Clamp a number between min and max */
export function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max)
}

/** Generate a random alphanumeric invite code */
export function generateInviteCode(length = 8): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let result = ''
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
}

/** Format a date as YYYY-MM-DD */
export function toDateString(date: Date = new Date()): string {
    return date.toISOString().split('T')[0]
}

/** Return today's date string in YYYY-MM-DD */
export function today(): string {
    return toDateString(new Date())
}

/** Convert class names conditionally (tiny cn utility) */
export function cn(...classes: (string | undefined | null | false)[]): string {
    return classes.filter(Boolean).join(' ')
}

const recordDateFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
})

const shortDateFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
})

const shortTimeFormatter = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
})

const monthYearFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
})

export function formatRecordDate(dateString: string) {
    const parsed = new Date(dateString)
    if (Number.isNaN(parsed.getTime())) return dateString
    return recordDateFormatter.format(parsed)
}

export function formatShortTimestamp(dateString: string) {
    const parsed = new Date(dateString)
    if (Number.isNaN(parsed.getTime())) return dateString
    return `${shortDateFormatter.format(parsed)} · ${shortTimeFormatter.format(parsed)}`
}

export function formatMonthYear(dateValue: Date | string) {
    const parsed = typeof dateValue === 'string' ? new Date(dateValue) : dateValue
    if (Number.isNaN(parsed.getTime())) return ''
    return monthYearFormatter.format(parsed)
}

export function formatTimeAgo(dateString: string) {
    const parsed = new Date(dateString)
    if (Number.isNaN(parsed.getTime())) return null
    const deltaMs = Date.now() - parsed.getTime()
    if (deltaMs < 0) return 'just now'
    const hours = Math.floor(deltaMs / (1000 * 60 * 60))
    if (hours < 24) {
        return `${Math.max(1, hours)}h ago`
    }
    const days = Math.floor(hours / 24)
    return `${Math.max(1, days)}d ago`
}
