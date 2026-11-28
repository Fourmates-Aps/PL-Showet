-- Per-category automated-notification kill-switch + admin vote-participants list.
--
-- 1) notification_settings: one row per broadcast category. The shared edge util
--    sendNotifications() reads this before every push and suppresses the whole
--    category when enabled = false (fail-closed). Service-role only (RLS, no
--    client policy). updated_by is the Clerk admin email (text) — admin auth is
--    Clerk, NOT Supabase auth, so no auth.users FK.
-- 2) get_round_vote_participants: admin-only (service_role) list of who voted in a
--    Player-of-the-Week round, with the player they picked. SECURITY DEFINER so it
--    can read auth.users email; execute granted to service_role only.

create table if not exists public.notification_settings (
  category   text primary key,
  enabled    boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table public.notification_settings enable row level security;
-- No select/insert/update/delete policy on purpose: only the service role (admin
-- API + edge functions) touches this table. RLS enabled + zero policies = deny all
-- for anon/authenticated. Belt-and-braces: also revoke table privileges so a future
-- permissive policy can't silently expose the kill-switch.
revoke all on public.notification_settings from anon, authenticated;

-- Seed the 4 categories, all enabled (= today's behavior). Admin flips off in the UI.
insert into public.notification_settings (category, enabled) values
  ('fixtures', true),
  ('player_vote', true),
  ('prize_draw', true),
  ('quiz', true)
on conflict (category) do nothing;

-- Admin-only participants for a Player-of-the-Week round.
create or replace function public.get_round_vote_participants(p_round_id uuid)
returns table (
  name      text,
  email     text,
  voted_for text,
  voted_at  timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    coalesce(nullif(p.public_name, ''), u.email) as name,
    u.email                                      as email,
    rp.name                                      as voted_for,
    v.created_at                                 as voted_at
  from public.fixtures_player_votes v
  join auth.users u                 on u.id = v.user_id
  left join public.profiles p       on p.id = v.user_id
  left join public.fixtures_round_players rp on rp.id = v.player_id
  where v.round_id = p_round_id
  order by v.created_at;
$$;

revoke all on function public.get_round_vote_participants(uuid) from public, anon, authenticated;
grant execute on function public.get_round_vote_participants(uuid) to service_role;
