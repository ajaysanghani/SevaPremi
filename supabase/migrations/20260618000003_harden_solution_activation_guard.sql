-- P3.10 Slice 3 (follow-up) — fully gate Solution-Template activation.
--
-- The original guard only blocked the direct draft→active jump, leaving a
-- draft→in_review→active path an author could walk via two self-updates
-- (the UPDATE policy lets authors edit their own row). With authoring now open
-- to all members, close that: ANY transition INTO 'active' requires a verifier
-- or editorial/moderator, regardless of the prior state. Authors still move
-- freely among draft / in_review / rejected / archived.

create or replace function public.guard_solution_workflow_state()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.workflow_state = 'active'
     and old.workflow_state is distinct from 'active'
     and not public.can_moderate()
     and not public.is_verifier() then
    raise exception 'solution can only be activated by a verifier or editorial approval';
  end if;
  return new;
end;
$$;
