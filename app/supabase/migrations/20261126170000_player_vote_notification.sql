-- Player of the Week — notification preference + recipients, mirroring the
-- fixtures_new_round pattern. Members who keep this on get a push when a vote
-- opens. Idempotent.

alter table public.notifications
  add column if not exists fixtures_player_vote boolean not null default true;

create or replace function public.get_user_ids_for_player_vote()
returns table (user_id uuid, expo_push_tokens text[])
language sql
stable
as $$
  select distinct n.user_id, n.expo_push_tokens
  from public.notifications n
  join public.profiles p on p.id = n.user_id
  where (p.is_member = true or p.is_legacy_member = true)
    and n.fixtures_player_vote = true
    and n.expo_push_tokens is not null;
$$;

grant execute on function public.get_user_ids_for_player_vote() to authenticated, service_role;
