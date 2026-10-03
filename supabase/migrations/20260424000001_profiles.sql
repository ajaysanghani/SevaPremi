-- profiles: per-user public identity. One row per auth.users row.
-- Created in this PR alongside its RLS policies and a negative-write test.

create extension if not exists citext;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext not null unique,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[A-Za-z0-9_-]{3,20}$')
);

comment on table public.profiles is
  'Public per-user identity. Mirrors auth.users; populated by handle_new_user trigger.';

-- updated_at maintenance
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Auto-create a profile row when a new auth.users row appears.
-- Pulls username from raw_user_meta_data; falls back to a generated handle.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  candidate text;
begin
  candidate := coalesce(
    nullif(new.raw_user_meta_data->>'username', ''),
    'user_' || substr(replace(new.id::text, '-', ''), 1, 10)
  );

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    candidate,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), candidate)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;

-- Anyone (including anon) can read profiles — usernames are public,
-- the same way reddit /u/<name> is public.
create policy profiles_select_public
on public.profiles
for select
using (true);

-- Inserts only by the owner. (The trigger uses security-definer so it
-- bypasses RLS for the post-signup insert.)
create policy profiles_insert_self
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

-- Updates only by the owner; ownership cannot be transferred.
create policy profiles_update_self
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- No delete policy → no API client can delete. Cascade from auth.users
-- handles cleanup when an account is removed.

-- Grants — RLS still gates row visibility.
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
