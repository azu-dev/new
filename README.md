# Discipline Tracker

A daily discipline journaling MVP — track entries, earn credibility ratings, join accountability pods.

**Stack:** Next.js 14 (App Router) · TailwindCSS · Supabase (Auth, Postgres, Storage) · Vercel

---

## Quick Start

### 1. Supabase Project Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. In the **SQL Editor**, run these files in order:
   ```
   supabase/schema.sql
   supabase/rls.sql
   supabase/seed.sql   (optional)
   ```
3. Follow `supabase/storage.md` to create the `proofs` bucket

### 2. Environment Variables

Copy `.env.local.example` to `.env.local` and fill in values from your Supabase project settings:

```bash
cp .env.local.example .env.local
```

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API → anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API → service_role key |

> **Keep `SUPABASE_SERVICE_ROLE_KEY` server-side only.** Never expose it to the client.

### 3. Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Auth Setup (Supabase Dashboard)

In **Authentication → URL Configuration**:
- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/auth/callback`

For production, add your Vercel URL there too.

---

## Deploy to Vercel

```bash
# Install Vercel CLI (optional)
npm i -g vercel

# Deploy
vercel
```

Or connect your GitHub repo in the [Vercel dashboard](https://vercel.com/new).

**Add environment variables in Vercel** → Project → Settings → Environment Variables (same 3 keys as above, plus your production Supabase URL/keys).

Update Supabase auth redirect URLs to include `https://your-app.vercel.app/auth/callback`.

---

## Project Structure

```
discipline-app/
├── app/                  # Next.js App Router pages
│   ├── dashboard/        # Protected dashboard
│   ├── pods/             # Pod list + [podId] detail
│   ├── submit/           # Daily entry form
│   ├── u/[userId]/       # Public profile
│   └── auth/             # Login + callback
├── actions/              # Server actions (business logic)
├── components/           # Reusable UI components
├── hooks/                # Client-side React hooks
├── lib/                  # Core logic + Supabase clients
├── types/                # TypeScript types
└── supabase/             # SQL schema, RLS, storage docs
```

---

## Scoring Formula

```
proof_score       = self_rating × 20          (max 100)
consistency_score = min(streak × 10, 100)
peer_score        = 70  (static MVP default)
screen_score      = 100 - deviation%

discipline_score  = 0.40 × proof_score
                  + 0.25 × consistency_score
                  + 0.20 × screen_score
                  + 0.15 × peer_score
                  → clamped [0, 100]
```

**Rating update:** `delta = 1.2 × (score − 70); rating = max(800, rating + delta)`

**Streak:** score ≥ 60 → streak++, else streak = 0

---

## Free Tier Safety

- No real-time subscriptions
- No background workers
- Images must be < 2 MB
- Supabase free tier: 500 MB DB, 1 GB Storage, 50K MAU
