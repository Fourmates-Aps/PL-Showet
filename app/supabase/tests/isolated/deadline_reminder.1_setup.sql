-- ============================================================================
-- Deadline reminder — part 1: minimal production-shaped schema, the function as
-- it was live on 2 Jan 2027, and proof of the bug.
-- Runs ONLY against an empty Postgres (CI service container).
--
-- Autumn has just ended with round 19 and round 1 of spring is about to start.
-- The reminder is for people who played recently: the last three rounds.
-- ============================================================================

create table public.profiles (id uuid primary key, name text not null, is_member boolean not null, is_legacy_member boolean not null);
create table public.notifications (
  user_id uuid primary key references public.profiles (id),
  expo_push_tokens text[],
  fixtures_deadline boolean not null,
  promotional boolean not null
);
create table public.fixtures_rounds (id uuid primary key default gen_random_uuid(), season_id uuid not null, number smallint not null, starts_at timestamptz not null, unique (season_id, number));
create table public.fixtures_matches (id uuid primary key default gen_random_uuid(), round_id uuid not null references public.fixtures_rounds (id), season_id uuid not null, round_number smallint not null);
create table public.fixtures_submissions (user_id uuid not null references public.profiles (id), match_id uuid not null references public.fixtures_matches (id), primary key (user_id, match_id));

-- Autumn = ...0a, spring = ...0b. One match a round is enough here.
insert into public.fixtures_rounds (season_id, number, starts_at)
  select '00000000-0000-0000-0000-00000000000a'::uuid, n, timestamptz '2026-08-21 18:00+00' + (n - 1) * interval '7 days' from generate_series(1, 19) n
  union all select '00000000-0000-0000-0000-00000000000b'::uuid, 1, timestamptz '2027-01-05 18:30+00'
  union all select '00000000-0000-0000-0000-00000000000b'::uuid, 2, timestamptz '2027-01-09 11:30+00';
insert into public.fixtures_matches (round_id, season_id, round_number) select id, season_id, number from public.fixtures_rounds;

insert into public.profiles values
  ('00000000-0000-0000-0000-0000000000a1', 'played autumn 19, forgot spring 1', true, false),
  ('00000000-0000-0000-0000-0000000000a2', 'already guessed spring 1', true, false),
  ('00000000-0000-0000-0000-0000000000a3', 'stopped after autumn 16', true, false),
  ('00000000-0000-0000-0000-0000000000a4', 'never played', true, false),
  ('00000000-0000-0000-0000-0000000000a5', 'turned the reminder off', true, false),
  ('00000000-0000-0000-0000-0000000000a6', 'not a member, accepts offers, played autumn 18', false, false),
  ('00000000-0000-0000-0000-0000000000a7', 'not a member, no offers', false, false),
  ('00000000-0000-0000-0000-0000000000a8', 'has no phone registered', true, false),
  ('00000000-0000-0000-0000-0000000000a9', 'legacy member, played autumn 18 and 19', false, true),
  ('00000000-0000-0000-0000-0000000000b1', 'stopped after autumn 17', true, false);
insert into public.notifications (user_id, expo_push_tokens, fixtures_deadline, promotional)
  select id, case when name = 'has no phone registered' then null else array['token'] end, name <> 'turned the reminder off', name like '%accepts offers%' from public.profiles;

create function public.played(_who text, _season uuid, _round int) returns void language sql as $$
  insert into public.fixtures_submissions select p.id, m.id from public.profiles p, public.fixtures_matches m
  where p.name = _who and m.season_id = _season and m.round_number = _round
$$;
select public.played('played autumn 19, forgot spring 1', '00000000-0000-0000-0000-00000000000a', 19),
  public.played('already guessed spring 1', '00000000-0000-0000-0000-00000000000b', 1),
  public.played('stopped after autumn 16', '00000000-0000-0000-0000-00000000000a', 16),
  public.played('turned the reminder off', '00000000-0000-0000-0000-00000000000a', 19),
  public.played('not a member, accepts offers, played autumn 18', '00000000-0000-0000-0000-00000000000a', 18),
  public.played('not a member, no offers', '00000000-0000-0000-0000-00000000000a', 19),
  public.played('has no phone registered', '00000000-0000-0000-0000-00000000000a', 19),
  public.played('legacy member, played autumn 18 and 19', '00000000-0000-0000-0000-00000000000a', 18),
  public.played('legacy member, played autumn 18 and 19', '00000000-0000-0000-0000-00000000000a', 19),
  public.played('stopped after autumn 17', '00000000-0000-0000-0000-00000000000a', 17);

-- Live on 2 Jan 2027, verbatim.
CREATE OR REPLACE FUNCTION public.get_user_ids_for_deadline_by_round(_season_id uuid, _round_number smallint)
 RETURNS TABLE(user_id uuid, expo_push_tokens text[], is_member boolean, has_submission boolean)
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT
    n.user_id,
    n.expo_push_tokens,
    (p.is_member OR p.is_legacy_member) AS is_member,
    EXISTS (
      SELECT 1
      FROM public.fixtures_submissions fs
      JOIN public.fixtures_matches fm ON fs.match_id = fm.id
      WHERE fm.season_id = _season_id
        AND fm.round_number = _round_number
        AND fs.user_id = n.user_id
    ) AS has_submission
  FROM public.notifications n
  JOIN public.profiles p ON p.id = n.user_id
  WHERE 
    (
      -- Members that have the 'fixtures_deadline' setting enabled
      (n.fixtures_deadline AND (p.is_member OR p.is_legacy_member)) OR
      -- Non-members that have the 'promotional' setting enabled
      (n.promotional AND NOT p.is_member AND NOT p.is_legacy_member)
    )
    AND n.expo_push_tokens IS NOT NULL
    -- If user has at least 1 submission for this season (last 3 rounds incl. current)
    AND EXISTS (
      SELECT 1
      FROM public.fixtures_submissions fs
      JOIN public.fixtures_matches fm ON fs.match_id = fm.id
      WHERE fm.season_id = _season_id
        AND fm.round_number > (_round_number - 3)
        AND fs.user_id = n.user_id
    );
$function$;

-- The same function under another name, to compare with after the fix.
do $do$ begin
  execute replace(pg_get_functiondef('public.get_user_ids_for_deadline_by_round(uuid, smallint)'::regprocedure), 'get_user_ids_for_deadline_by_round', 'reminder_before');
end $do$;

-- RED: in round 1 nobody who forgot is reminded.
do $$
begin
  if exists (select 1 from public.get_user_ids_for_deadline_by_round('00000000-0000-0000-0000-00000000000b', 1::smallint) where not has_submission) then
    raise exception 'RED check failed: expected the live version to skip everyone who forgot round 1';
  end if;
  raise notice 'PASS (red): without the fix nobody who forgot round 1 is reminded';
end
$$;
