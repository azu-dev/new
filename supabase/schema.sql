-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================
-- USERS
-- ============================================================
create table if not exists public.users (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text not null default '',
  email         text not null default '',
  rating        integer not null default 1000,
  current_streak integer not null default 0,
  created_at    timestamptz not null default now()
);

-- ============================================================
-- PODS
-- ============================================================
create table if not exists public.pods (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  invite_code text not null unique,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- POD MEMBERS
-- ============================================================
create table if not exists public.pod_members (
  user_id    uuid not null references public.users(id) on delete cascade,
  pod_id     uuid not null references public.pods(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (user_id, pod_id)
);

-- ============================================================
-- ENTRIES
-- ============================================================
create table if not exists public.entries (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.users(id) on delete cascade,
  date                 date not null,
  screen_time_minutes  integer not null default 0,
  proof_url            text,
  self_rating          integer not null check (self_rating between 1 and 5),
  discipline_score     numeric(5,2) not null default 0,
  created_at           timestamptz not null default now(),
  unique (user_id, date)     -- one entry per user per day
);

-- ============================================================
-- RATING HISTORY
-- ============================================================
create table if not exists public.rating_history (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  rating     integer not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- PEER REVIEWS
-- ============================================================
create table if not exists public.peer_reviews (
  id                uuid primary key default gen_random_uuid(),
  pod_id            uuid not null references public.pods(id) on delete cascade,
  reviewer_user_id  uuid not null references public.users(id) on delete cascade,
  target_user_id    uuid not null references public.users(id) on delete cascade,
  entry_date        date not null,
  score             integer not null check (score between 1 and 5),
  confidence        numeric(3,2),
  created_at        timestamptz not null default now(),
  check (reviewer_user_id <> target_user_id),
  unique (pod_id, reviewer_user_id, target_user_id, entry_date)
);

-- ============================================================
-- TRUST GRAPH EDGES
-- ============================================================
create table if not exists public.trust_edges (
  from_user   uuid not null references public.users(id) on delete cascade,
  to_user     uuid not null references public.users(id) on delete cascade,
  trust_weight numeric(10,4) not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (from_user, to_user)
);

-- ============================================================
-- MIGRATIONS / SCHEMA UPDATES
-- ============================================================

-- Add username column if it doesn't exist
alter table public.users
add column if not exists username text unique;

-- Populate usernames from email for existing users
update public.users
set username = lower(split_part(email, '@', 1))
where username is null and email != '';
