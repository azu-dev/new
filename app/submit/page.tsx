export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabaseServer'
import EntryForm from '@/components/EntryForm'

export default async function SubmitPage() {
    const supabase = createServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) redirect('/auth/login')

    return (
        <div className="mx-auto max-w-xl px-4 py-10 section-stack">
            <section className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">Daily discipline</p>
                <h1 className="text-2xl font-bold text-white">Submit today&apos;s entry</h1>
                <p className="text-sm text-muted">
                    Record one honest log. The entry fuels your rating, streak, and graph so the momentum feels real.
                </p>
            </section>

            <section>
                <div className="card-base">
                    <EntryForm userId={session.user.id} />
                </div>
                <p className="mt-4 text-sm text-subtle">Consistency feeds proof, pods, and the credibility curve.</p>
            </section>
        </div>
    )
}
