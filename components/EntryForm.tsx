'use client'

import { submitEntry } from '@/actions/submitEntry'
import { useFormState } from 'react-dom'

interface Props {
    userId: string
}

export default function EntryForm({ userId }: Props) {
    const [state, formAction] = useFormState(submitEntry, null)

    return (
        <form
            action={formAction}
            encType="multipart/form-data"
            className="space-y-5"
        >
            <input type="hidden" name="userId" value={userId} />

            {state?.error && (
                <div className="rounded-2xl border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-sm text-rose-100">
                    Error: {state.error}
                </div>
            )}

            {state?.success && (
                <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-100">
                    Today is sealed. <span className="opacity-70">Your future self will read this.</span>
                </div>
            )}

            <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-subtle">
                    Effort rating (1–5)
                </label>
                <input
                    type="number"
                    name="selfRating"
                    min={1}
                    max={5}
                    required
                    inputMode="numeric"
                    className="w-full rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-3 py-2 text-sm text-white placeholder:text-subtle focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
            </div>

            <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-subtle">
                    Screen time (minutes)
                </label>
                <input
                    type="number"
                    name="screenTimeMinutes"
                    required
                    inputMode="numeric"
                    className="w-full rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-3 py-2 text-sm text-white placeholder:text-subtle focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
            </div>

            <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-subtle">
                    Proof (optional)
                </label>
                <input
                    type="file"
                    name="proofFile"
                    accept="image/png,image/jpeg,image/webp"
                    className="w-full rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.02)] px-3 py-2 text-sm text-white file:bg-transparent file:text-sm file:font-semibold file:text-subtle focus:outline-none"
                />
            </div>

            <button
                type="submit"
                className="w-full rounded-2xl bg-gradient-to-r from-indigo-500/90 via-fuchsia-500/80 to-purple-500/90 py-2 text-sm font-semibold uppercase tracking-[0.3em] text-white transition duration-150 ease-out hover:brightness-110"
            >
                Record today
            </button>
        </form>
    )
}
