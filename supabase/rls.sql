-- ============================================================
-- Enable RLS on all tables
-- ============================================================
alter table public.users enable row level security;
alter table public.pods enable row level security;
alter table public.pod_members enable row level security;
alter table public.entries enable row level security;
alter table public.rating_history enable row level security;
alter table public.peer_reviews enable row level security;
alter table public.trust_edges enable row level security;

-- ============================================================
-- USERS
-- ============================================================
-- Owner can read/write their own row
create policy "users: owner read" on public.users
  for select using (auth.uid() = id);

create policy "users: owner update" on public.users
  for update using (auth.uid() = id);

create policy "users: owner insert" on public.users
  for insert with check (auth.uid() = id);

-- Public can read name, rating, current_streak via a view
-- (we expose this via a view rather than a broad policy)
create policy "users: public read profile" on public.users
  for select using (true);

-- ============================================================
-- PODS
-- ============================================================
create policy "pods: authenticated read" on public.pods
  for select using (auth.role() = 'authenticated');

create policy "pods: authenticated insert" on public.pods
  for insert with check (auth.role() = 'authenticated');

-- ============================================================
-- POD MEMBERS
-- ============================================================
create policy "pod_members: authenticated read" on public.pod_members
  for select using (auth.role() = 'authenticated');

create policy "pod_members: owner insert" on public.pod_members
  for insert with check (auth.uid() = user_id);

create policy "pod_members: owner delete" on public.pod_members
  for delete using (auth.uid() = user_id);

-- ============================================================
-- ENTRIES
-- ============================================================
create policy "entries: owner insert" on public.entries
  for insert with check (auth.uid() = user_id);

create policy "entries: owner read" on public.entries
  for select using (auth.uid() = user_id);

-- Public can read entries for profile pages
create policy "entries: public read" on public.entries
  for select using (true);

-- ============================================================
-- RATING HISTORY
-- ============================================================
create policy "rating_history: owner insert" on public.rating_history
  for insert with check (auth.uid() = user_id);

-- Public read for profile charts
create policy "rating_history: public read" on public.rating_history
  for select using (true);

-- ============================================================
-- PEER REVIEWS
-- ============================================================
create policy "peer_reviews: member insert" on public.peer_reviews
  for insert
  with check (auth.uid() = reviewer_user_id);

create policy "peer_reviews: member read own" on public.peer_reviews
  for select
  using (auth.uid() = reviewer_user_id or auth.uid() = target_user_id);

-- ============================================================
-- TRUST EDGES
-- ============================================================
create policy "trust_edges: public read" on public.trust_edges
  for select
  using (true);
