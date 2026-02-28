import type { Pod } from '@/types/pod'

interface PodCardProps {
    pod: Pod
    memberCount?: number
}

export default function PodCard({ pod, memberCount }: PodCardProps) {
    return (
        <div className="card-base transition duration-150 ease-out hover:border-white/20">
            <div className="flex items-start justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-white">{pod.name}</h3>
                    {memberCount !== undefined && (
                        <p className="text-sm text-subtle">
                            {memberCount} member{memberCount !== 1 ? 's' : ''}
                        </p>
                    )}
                </div>
                <span className="rounded-full border border-white/15 bg-[rgba(255,255,255,0.04)] px-3 py-1 text-xs font-semibold tracking-[0.2em] text-subtle">
                    {pod.invite_code}
                </span>
            </div>
        </div>
    )
}
