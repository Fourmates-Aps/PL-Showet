-- Automated weekly prize draw ("Lykkehjul" / lucky draw).
-- Admin schedules a prize with a draw_time; ALL active members are auto-entered;
-- pg_cron runs execute_due_draws() every minute, which cryptographically picks
-- one winner at draw_time. The app wheel is a visual-only reveal of the result.

-- Replace the earlier per-user spin prototype.
drop function if exists public.spin_wheel();
drop table if exists public.wheel_spins;
drop table if exists public.wheel_segments;

create extension if not exists pgcrypto;

do $$ begin
  create type public."PrizeStatus" as enum ('scheduled', 'drawing', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

create table if not exists public.prizes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  image text,
  draw_time timestamptz not null,
  status public."PrizeStatus" not null default 'scheduled',
  created_at timestamptz not null default now()
);

create index if not exists prizes_status_draw_time_idx on public.prizes (status, draw_time);

create table if not exists public.draw_results (
  id uuid primary key default gen_random_uuid(),
  prize_id uuid not null unique references public.prizes(id) on delete cascade,
  winner_user_id uuid references public.profiles(id) on delete set null,
  winner_name text,
  winner_email text,
  random_seed text,
  audit_log jsonb not null default '{}'::jsonb,
  executed_at timestamptz not null default now()
);

alter table public.prizes enable row level security;
alter table public.draw_results enable row level security;

-- Public read: the app shows the current draw + a public Hall of Fame.
drop policy if exists "prizes_read" on public.prizes;
create policy "prizes_read" on public.prizes for select using (true);

-- draw_results holds winner PII (winner_email) and the raw random_seed — do NOT expose
-- it with a public policy. RLS is enabled with no anon/authenticated policy, so only the
-- service role (admin API) reads the base table. The app reads the PII-free view below.
drop policy if exists "draw_results_read" on public.draw_results;

-- PII-free public view for the app (current winner + Hall of Fame). It is owner-privileged
-- (reads past the base table's RLS) but only exposes non-sensitive columns.
create or replace view public.draw_results_public as
  select dr.id, dr.prize_id, dr.winner_user_id, dr.winner_name, dr.executed_at,
         p.title as prize_title, p.image as prize_image
  from public.draw_results dr
  join public.prizes p on p.id = dr.prize_id;

grant select on public.draw_results_public to anon, authenticated;

-- No client writes: admin (service role) manages prizes; the cron function writes results.

-- Executes every due draw. Returns how many prizes it processed.
create or replace function public.execute_due_draws()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prize record;
  v_count integer;
  v_processed integer := 0;
  v_seed text;
  v_idx bigint;
  v_winner uuid;
  v_winner_name text;
  v_winner_email text;
  v_started timestamptz;
begin
  for v_prize in
    select id from public.prizes
    where status = 'scheduled' and draw_time <= now()
    order by draw_time asc
  loop
    v_started := clock_timestamp();

    -- Atomic claim (replaces the Redis lock): only one worker flips scheduled → drawing.
    update public.prizes set status = 'drawing'
    where id = v_prize.id and status = 'scheduled';
    if not found then continue; end if;

    -- Eligible participants = all active members, excluding staff (same filter as draw_winner).
    select count(*) into v_count
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.is_member = true
      and u.email not like '%@plshowet.dk%'
      and u.email not like '%@redmenfamily.dk%'
      and u.email not like '%@mortenkaltoft.com%'
      and u.email <> 'steffenlbrandt@gmail.com';

    if v_count = 0 then
      update public.prizes set status = 'cancelled' where id = v_prize.id;
      insert into public.draw_results (prize_id, audit_log)
      values (v_prize.id, jsonb_build_object('total_participants', 0, 'reason', 'no_participants'))
      on conflict (prize_id) do nothing;
      v_processed := v_processed + 1;
      continue;
    end if;

    -- Cryptographically secure, verifiable index: seed → first 8 hex → 32-bit int mod N.
    v_seed := encode(gen_random_bytes(16), 'hex');
    v_idx := (('x' || substr(v_seed, 1, 8))::bit(32)::bigint) % v_count;

    select p.id, p.public_name, u.email
    into v_winner, v_winner_name, v_winner_email
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.is_member = true
      and u.email not like '%@plshowet.dk%'
      and u.email not like '%@redmenfamily.dk%'
      and u.email not like '%@mortenkaltoft.com%'
      and u.email <> 'steffenlbrandt@gmail.com'
    order by p.id
    offset v_idx limit 1;

    insert into public.draw_results (prize_id, winner_user_id, winner_name, winner_email, random_seed, audit_log)
    values (
      v_prize.id, v_winner, v_winner_name, v_winner_email, v_seed,
      jsonb_build_object(
        'total_participants', v_count,
        'winner_index', v_idx,
        'duration_ms', round(extract(epoch from (clock_timestamp() - v_started)) * 1000),
        'executed_by', 'pg_cron:execute_due_draws'
      )
    )
    on conflict (prize_id) do nothing;

    update public.prizes set status = 'completed' where id = v_prize.id;
    v_processed := v_processed + 1;
  end loop;

  return v_processed;
end;
$$;

-- Eligible participant count for the app's countdown screen (all members are
-- auto-entered). SECURITY DEFINER so the app can read it past profiles' RLS.
create or replace function public.active_member_count()
returns integer
language sql
security definer
set search_path = public
stable
as $$
  select count(*)::int
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.is_member = true
    and u.email not like '%@plshowet.dk%'
    and u.email not like '%@redmenfamily.dk%'
    and u.email not like '%@mortenkaltoft.com%'
    and u.email <> 'steffenlbrandt@gmail.com';
$$;

grant execute on function public.active_member_count() to authenticated, anon;

-- Only the service role (admin API) and pg_cron may run the draw; regular users can't
-- force it early.
revoke execute on function public.execute_due_draws() from public;
grant execute on function public.execute_due_draws() to service_role;

-- Schedule the draw for Monday ~12:00 Europe/Copenhagen. pg_cron runs in UTC, so two
-- weekly ticks cover both DST offsets (10:00 UTC = 12:00 CEST in summer, 11:00 UTC =
-- 12:00 CET in winter). The `draw_time <= now()` gate inside execute_due_draws() makes
-- the tick that doesn't match the current offset a harmless no-op.
-- Requires the pg_cron extension (enable it in Dashboard → Database → Extensions if the
-- next statement errors).
create extension if not exists pg_cron;
select cron.schedule('execute-due-draws', '0 10,11 * * 1', $$ select public.execute_due_draws(); $$);
