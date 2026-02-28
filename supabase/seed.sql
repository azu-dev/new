-- Seed file for local development only
-- Run AFTER schema.sql and rls.sql
-- NOTE: user IDs must match real auth.users rows created via Supabase Auth
-- Replace UUIDs below with actual user IDs after you sign up locally

-- Example pod
insert into public.pods (id, name, invite_code) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Morning Warriors', 'MORN-7X2Q')
on conflict do nothing;

-- Example entries (these will fail without a matching user row)
-- insert into public.entries (user_id, date, screen_time_minutes, self_rating, discipline_score)
-- values ('YOUR-USER-UUID', current_date, 90, 4, 75.5);
