-- New-quiz push: notification preference + recipients, mirroring the
-- player-vote pattern. Members who keep this on get a push when a quiz goes
-- live. Idempotent.

alter table public.notifications
  add column if not exists quiz boolean not null default true;

create or replace function public.get_user_ids_for_quiz()
returns table (user_id uuid, expo_push_tokens text[])
language sql
stable
as $$
  select distinct n.user_id, n.expo_push_tokens
  from public.notifications n
  join public.profiles p on p.id = n.user_id
  where (p.is_member = true or p.is_legacy_member = true)
    and n.quiz = true
    and n.expo_push_tokens is not null;
$$;

grant execute on function public.get_user_ids_for_quiz() to authenticated, service_role;
