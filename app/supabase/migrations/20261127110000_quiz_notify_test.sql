-- Dev helper: resolve one user's push tokens by email, so the new-quiz push can
-- be sent to a single test account (the developer) instead of all members while
-- developing. Service-role only — never exposed to clients (it reads auth.users).

create or replace function public.get_push_tokens_for_email(_email text)
returns table (user_id uuid, expo_push_tokens text[])
language sql
stable
security definer
set search_path = public
as $$
  select n.user_id, n.expo_push_tokens
  from public.notifications n
  join auth.users u on u.id = n.user_id
  where lower(u.email) = lower(_email)
    and n.expo_push_tokens is not null;
$$;

revoke all on function public.get_push_tokens_for_email(text) from public, anon, authenticated;
grant execute on function public.get_push_tokens_for_email(text) to service_role;
