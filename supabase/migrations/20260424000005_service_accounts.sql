-- Service accounts: editorial@sevapremi.com + research@sevapremi.com
-- Auto-confirmed emails. Passwords are locked (random bcrypt — reset via
-- Supabase dashboard if console access is ever needed).
-- Deterministic UUIDs so SEED_EDITORIAL_AUTHOR_ID is predictable across envs.
-- Idempotent: guarded by email existence checks.

do $$
declare
  v_editorial_id uuid := 'e0000000-0000-0000-0000-000000000001';
  v_research_id  uuid := 'e0000000-0000-0000-0000-000000000002';
begin

  -- ── editorial@sevapremi.com ─────────────────────────────────────────────
  if not exists (select 1 from auth.users where email = 'editorial@sevapremi.com') then
    insert into auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change
    ) values (
      v_editorial_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'editorial@sevapremi.com',
      extensions.crypt(gen_random_uuid()::text || gen_random_uuid()::text, extensions.gen_salt('bf')),
      now(),
      jsonb_build_object(
        'username',     'editorial_team',
        'full_name',    'SevaPremi Editorial Team',
        'display_name', 'SevaPremi Editorial Team'
      ),
      now(),
      now(),
      '', '', '', ''
    );
    -- handle_new_user trigger fires automatically and creates the profile row.
  else
    -- Account exists: upsert profile (may be absent after a public schema reset).
    insert into public.profiles (id, username, display_name)
    values (v_editorial_id, 'editorial_team', 'SevaPremi Editorial Team')
    on conflict (id) do update
      set display_name = 'SevaPremi Editorial Team',
          updated_at   = now();
  end if;

  -- ── research@sevapremi.com ──────────────────────────────────────────────
  if not exists (select 1 from auth.users where email = 'research@sevapremi.com') then
    insert into auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change
    ) values (
      v_research_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'research@sevapremi.com',
      extensions.crypt(gen_random_uuid()::text || gen_random_uuid()::text, extensions.gen_salt('bf')),
      now(),
      jsonb_build_object(
        'username',     'research_team',
        'full_name',    'SevaPremi Research Team',
        'display_name', 'SevaPremi Research Team'
      ),
      now(),
      now(),
      '', '', '', ''
    );
  else
    -- Account exists: upsert profile (may be absent after a public schema reset).
    insert into public.profiles (id, username, display_name)
    values (v_research_id, 'research_team', 'SevaPremi Research Team')
    on conflict (id) do update
      set display_name = 'SevaPremi Research Team',
          updated_at   = now();
  end if;

end;
$$;
