-- Update handle_new_user to capture avatar_url and full_name from Google OAuth metadata.
-- Google stores display name as raw_user_meta_data->>'full_name', avatar as 'avatar_url'.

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

  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    candidate,
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'display_name', ''),
      candidate
    ),
    nullif(new.raw_user_meta_data->>'avatar_url', '')
  );
  return new;
end;
$$;
