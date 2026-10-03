-- P3.1: username change cooldown tracking
-- Adds username_changed_at so the app can enforce a 30-day cooldown on
-- username changes. No RLS change needed — profiles_update_self already
-- restricts UPDATE to the row owner (auth.uid() = id).

alter table public.profiles
  add column if not exists username_changed_at timestamptz;

-- No new GRANTs needed: `grant update on public.profiles to authenticated`
-- was applied in 20260424000001_profiles.sql and covers this column.
