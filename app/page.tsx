import Link from 'next/link'

const stats = [
  {
    label: 'Discipline Score',
    value: '0 → 100',
    desc: 'Deterministic daily ledger that never lies',
  },
  {
    label: 'Credibility Rating',
    value: '800+',
    desc: 'Reputation accrued through permanent logs',
  },
  {
    label: 'Accountability Pods',
    value: 'Invite only',
    desc: 'Purposeful circles that keep you honest',
  },
]

const storyBlocks = [
  {
    title: 'Identity',
    value: 'Founders & operators',
    desc: 'Public records of the people who keep showing up.',
  },
  {
    title: 'Metrics',
    value: 'Living credibility signals',
    desc: 'A single rating held steady by every recorded moment.',
  },
  {
    title: 'Proof',
    value: 'Temporal history',
    desc: 'Entries are sealed in a permanent ledger.',
  },
  {
    title: 'Presence',
    value: 'Pods & timelines',
    desc: 'Active members and recent reviews signal social gravity.',
  },
]

export default function LandingPage() {
  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 pb-16 pt-10 text-center">
      <div className="relative z-10 mx-auto w-full max-w-4xl">
        {/* Top system tagline */}
        <div className="mb-6 text-[0.7rem] font-semibold uppercase tracking-[0.45em] text-muted">
          Personal credibility layer
        </div>

        {/* Hero */}
        <h1 className="text-4xl font-extrabold leading-tight text-white sm:text-6xl">
          A living credibility ledger.
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-subtle sm:text-xl">
          Discipline isn&apos;t an app — it&apos;s a public system that preserves every entry,
          streak, and signal over time.
        </p>

        {/* CTA buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/auth/login"
            className="rounded-2xl border border-white/20 px-8 py-3 text-sm font-semibold uppercase tracking-[0.3em] text-white transition hover:border-white/40"
          >
            Start building
          </Link>

          <Link
            href="/u/demo"
            className="rounded-2xl border border-white/10 px-8 py-3 text-sm font-semibold uppercase tracking-[0.3em] text-subtle transition hover:border-white/40"
          >
            Open record
          </Link>
        </div>

        <p className="mt-10 text-xs uppercase tracking-[0.4em] text-muted">
          Reputation built in logs, not claims.
        </p>

        {/* Stats */}
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="card-base card-muted space-y-2 text-left">
              <p className="text-3xl font-semibold text-right text-white">{stat.value}</p>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-subtle">
                {stat.label}
              </p>
              <p className="text-sm text-muted">{stat.desc}</p>
            </div>
          ))}
        </div>

        {/* Story blocks */}
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {storyBlocks.map((block) => (
            <div
              key={block.title}
              className="card-base flex flex-col gap-1 text-left border border-white/5 bg-[rgba(255,255,255,0.01)]"
            >
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.4em] text-subtle">
                {block.title}
              </p>
              <p className="text-lg font-semibold text-white">{block.value}</p>
              <p className="text-sm text-muted">{block.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}