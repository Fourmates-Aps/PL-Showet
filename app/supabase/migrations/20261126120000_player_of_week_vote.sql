-- ============================================================================
-- Player of the Week — vote feature (Power Fixtures).
--
-- Members vote for a "Player of the Week" each round. Candidates are the lineup
-- of the round's Match of the Week (fixtures_matches.motw = true), synced from
-- Sportmonks (include=lineups.player) into fixtures_round_players by an edge fn.
-- One vote per user per round, changeable while the admin keeps the vote open.
--
-- Mirrors the fixtures_submissions one-row-per-user + RLS pattern and the
-- get_round_prediction_stats members-only, counts-only tally pattern.
-- Idempotent: safe to re-apply.
-- ============================================================================

create extension if not exists pgcrypto;

-- ── 1. Candidates: the MOTW match lineup for a round ────────────────────────
create table if not exists public.fixtures_round_players (
  id                   uuid primary key default gen_random_uuid(),
  round_id             uuid not null references public.fixtures_rounds (id) on delete cascade,
  match_id             uuid not null references public.fixtures_matches (id) on delete cascade,
  sportmonks_player_id integer not null,
  name                 text not null,
  club                 text not null,          -- 3-letter club code (player's team in the match)
  position             text,                   -- position label (from Sportmonks position_id)
  image_url            text,
  created_at           timestamptz not null default now(),
  unique (round_id, sportmonks_player_id)
);
create index if not exists fixtures_round_players_round_idx on public.fixtures_round_players (round_id);

alter table public.fixtures_round_players enable row level security;

-- Any authenticated user can read the candidate list. Writes are service_role
-- only (the sync edge fn), which bypasses RLS — so no write policy is defined.
drop policy if exists "read_round_players" on public.fixtures_round_players;
create policy "read_round_players" on public.fixtures_round_players
  for select to authenticated using (true);

-- ── 2. The open/close flag on the round (admin toggle; mirrors motw) ────────
alter table public.fixtures_rounds
  add column if not exists player_vote_open boolean not null default false;

-- ── 3. Votes: one per user per round, changeable while the vote is open ──────
create table if not exists public.fixtures_player_votes (
  user_id    uuid not null default auth.uid(),
  round_id   uuid not null references public.fixtures_rounds (id) on delete cascade,
  player_id  uuid not null references public.fixtures_round_players (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, round_id)
);
create index if not exists fixtures_player_votes_round_idx on public.fixtures_player_votes (round_id);
create index if not exists fixtures_player_votes_player_idx on public.fixtures_player_votes (player_id);

alter table public.fixtures_player_votes enable row level security;

-- A user sees only their own vote.
drop policy if exists "select_own_player_vote" on public.fixtures_player_votes;
create policy "select_own_player_vote" on public.fixtures_player_votes
  for select to authenticated using (user_id = auth.uid());

-- Insert/update own vote only while the round's vote is open AND the pick is a
-- candidate of that same round.
drop policy if exists "insert_valid_player_vote" on public.fixtures_player_votes;
create policy "insert_valid_player_vote" on public.fixtures_player_votes
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public.fixtures_rounds r where r.id = round_id and r.player_vote_open)
    and exists (select 1 from public.fixtures_round_players p where p.id = player_id and p.round_id = round_id)
  );

drop policy if exists "update_valid_player_vote" on public.fixtures_player_votes;
create policy "update_valid_player_vote" on public.fixtures_player_votes
  for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.fixtures_rounds r where r.id = round_id and r.player_vote_open)
    and exists (select 1 from public.fixtures_round_players p where p.id = player_id and p.round_id = round_id)
  );

-- Keep updated_at fresh when a user changes their pick.
create or replace function public.set_player_vote_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_fixtures_player_votes_updated_at on public.fixtures_player_votes;
create trigger trg_fixtures_player_votes_updated_at
  before update on public.fixtures_player_votes
  for each row execute function public.set_player_vote_updated_at();

-- ── 4. Tally: one call → every candidate's vote count + the caller's pick ────
-- Members only, counts only (never a row traceable to a person) — same gate as
-- get_round_prediction_stats. Readable whether the vote is open or closed so the
-- winner can be shown after close.
create or replace function public.get_round_player_vote_stats(_round_id uuid)
returns table (
  player_id            uuid,
  sportmonks_player_id integer,
  name                 text,
  club                 text,
  "position"           text,
  image_url            text,
  votes                bigint,
  is_my_pick           boolean
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with allowed as (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and (p.is_member or p.is_legacy_member)
  ),
  my as (
    select v.player_id
    from public.fixtures_player_votes v
    where v.round_id = _round_id
      and v.user_id = (select auth.uid())
  ),
  counts as (
    select v.player_id, count(*) as votes
    from public.fixtures_player_votes v
    where v.round_id = _round_id
    group by v.player_id
  )
  select
    rp.id,
    rp.sportmonks_player_id,
    rp.name,
    rp.club,
    rp.position,
    rp.image_url,
    coalesce(c.votes, 0) as votes,
    (rp.id = (select player_id from my)) as is_my_pick
  from public.fixtures_round_players rp
  left join counts c on c.player_id = rp.id
  where rp.round_id = _round_id
    and exists (select 1 from allowed)
  order by coalesce(c.votes, 0) desc, rp.name;
$$;

grant execute on function public.get_round_player_vote_stats(uuid) to authenticated, service_role;

comment on function public.get_round_player_vote_stats(uuid) is
  'Player-of-the-Week vote tally for one round: every candidate with its vote count and whether it is the caller''s pick. Members only; counts only, never individual votes.';
