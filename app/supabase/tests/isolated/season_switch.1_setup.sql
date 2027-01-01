-- ============================================================================
-- Season switch — part 1: minimal production-shaped schema and data.
-- Runs ONLY against an empty Postgres (CI service container).
--
-- Foreign keys, unique constraints and determine_defending_champion() are copied
-- from production: the switch relies on ON UPDATE CASCADE carrying matches and
-- stats along when a round moves to another season.
--
-- State: Monday 4 Jan 2027, after the vote for round 19 opened. Round 19 is
-- finished, round 20 was created by the cron and has guesses in it.
-- ============================================================================

create schema private;

create table public.profiles (id uuid primary key);

create table public.fixtures_tournaments (id uuid primary key);

create table public.fixtures_seasons (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tournament_id uuid not null references public.fixtures_tournaments (id),
  sportmonks_id integer not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  name text not null,
  published boolean not null default false,
  active boolean not null default false
);

create table public.fixtures_rounds (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.fixtures_seasons (id) on update cascade on delete cascade,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  number smallint not null default 0,
  published boolean not null default false,
  active boolean not null default false,
  player_vote_open boolean not null default false,
  player_vote_closes_at timestamptz,
  unique (season_id, number)
);

create table public.fixtures_matches (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.fixtures_rounds (id) on update cascade on delete cascade,
  season_id uuid not null references public.fixtures_seasons (id) on update cascade on delete cascade,
  round_number smallint not null,
  sportmonks_id integer not null unique,
  home text not null,
  away text not null,
  home_score smallint not null default 0,
  away_score smallint not null default 0,
  state smallint not null,
  starts_at timestamptz not null,
  foreign key (season_id, round_number) references public.fixtures_rounds (season_id, number) on update cascade on delete restrict
);

create table public.fixtures_submissions (
  user_id uuid not null references public.profiles (id),
  match_id uuid not null references public.fixtures_matches (id) on update cascade on delete restrict,
  home_score smallint not null,
  away_score smallint not null,
  points smallint not null default 0,
  primary key (user_id, match_id)
);

create table public.fixtures_stats (
  season_id uuid not null,
  user_id uuid not null references public.profiles (id),
  round_number smallint not null,
  points integer not null,
  rank integer not null,
  total_points integer not null,
  overall_rank integer not null,
  primary key (user_id, round_number, season_id),
  foreign key (season_id, round_number) references public.fixtures_rounds (season_id, number) on update cascade on delete restrict
);

create table public.fixtures_leagues (id uuid primary key, name text not null, defending_champion_pl uuid);

create table private.fixtures_leagues_members (
  league_id uuid not null references public.fixtures_leagues (id),
  user_id uuid not null references public.profiles (id),
  primary key (league_id, user_id)
);

create table public.fixtures_main_prizes (
  id uuid primary key default gen_random_uuid(),
  rank integer not null,
  name text not null default '',
  price text,
  image text,
  link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Verbatim from production.
create or replace function public.determine_defending_champion(_season_id uuid)
 returns void
 language plpgsql
as $function$
DECLARE
  _max_round int;
BEGIN
  SELECT MAX(fr.number)
  INTO _max_round
  FROM public.fixtures_rounds fr
  WHERE fr.season_id = _season_id;

  IF _max_round IS NULL THEN
    UPDATE public.fixtures_leagues SET defending_champion_pl = NULL;
    RETURN;
  END IF;

  WITH per_user AS (
    SELECT lm.league_id, fs.user_id, fs.total_points
    FROM private.fixtures_leagues_members lm
    JOIN public.fixtures_stats fs
      ON fs.user_id = lm.user_id
     AND fs.season_id = _season_id
     AND fs.round_number = _max_round
  ),
  rankings AS (
    SELECT pu.league_id, pu.user_id, pu.total_points,
      RANK() OVER (PARTITION BY pu.league_id ORDER BY pu.total_points DESC) AS rnk,
      COUNT(*) OVER (PARTITION BY pu.league_id, pu.total_points) AS tie_count
    FROM per_user pu
  ),
  winners AS (
    SELECT r.league_id,
      CASE WHEN r.rnk = 1 AND r.tie_count = 1 THEN r.user_id ELSE NULL END AS winner_user_id
    FROM rankings r
    WHERE r.rnk = 1
  )
  UPDATE public.fixtures_leagues fl
  SET defending_champion_pl = w.winner_user_id
  FROM winners w
  WHERE w.league_id = fl.id;

  UPDATE public.fixtures_leagues fl
  SET defending_champion_pl = NULL
  WHERE NOT EXISTS (
    SELECT 1
    FROM private.fixtures_leagues_members lm
    JOIN public.fixtures_stats fs
      ON fs.user_id = lm.user_id
     AND fs.season_id = _season_id
     AND fs.round_number = _max_round
    WHERE lm.league_id = fl.id
  );
END;
$function$;

-- Four players; ...a1 wins autumn, ...a2 won last spring, a3 and a4 are level.
insert into public.profiles (id) values
  ('00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000a3'), ('00000000-0000-0000-0000-0000000000a4');

insert into public.fixtures_tournaments (id) values ('1d4993b0-1574-495b-bfa6-16bcd550deb7');

insert into public.fixtures_seasons (id, tournament_id, sportmonks_id, name, active, published, starts_at, ends_at) values
  ('a36f24e7-290a-477a-b456-1faa887460d6', '1d4993b0-1574-495b-bfa6-16bcd550deb7', 25583, 'Forår ''26', false, true, '2026-01-02 22:24:24+00', '2026-05-25 21:23:49+00'),
  ('122760da-de01-469e-bbda-10fb2804f154', '1d4993b0-1574-495b-bfa6-16bcd550deb7', 28083, '2026-27', true, true, now() - interval '4 months', now() + interval '5 months');

insert into public.fixtures_rounds (id, season_id, number, active, published, starts_at, ends_at, player_vote_open, player_vote_closes_at) values
  ('00000000-0000-0000-0000-000000002619', 'a36f24e7-290a-477a-b456-1faa887460d6', 19, true, true, '2026-05-23', '2026-05-26', false, '2026-11-30'),
  ('00000000-0000-0000-0000-000000000018', '122760da-de01-469e-bbda-10fb2804f154', 18, true, true, now() - interval '6 days', now() - interval '2 days', false, null),
  ('00000000-0000-0000-0000-000000000019', '122760da-de01-469e-bbda-10fb2804f154', 19, true, true, now() - interval '3 days', now() + interval '2 days', true, now() + interval '12 hours'),
  ('00000000-0000-0000-0000-000000000020', '122760da-de01-469e-bbda-10fb2804f154', 20, false, true, now() + interval '35 hours', now() + interval '6 days', false, null);

insert into public.fixtures_matches (id, round_id, season_id, round_number, sportmonks_id, home, away, home_score, away_score, state, starts_at) values
  ('00000000-0000-0000-0000-000000001801', '00000000-0000-0000-0000-000000000018', '122760da-de01-469e-bbda-10fb2804f154', 18, 1801, 'EVE', 'FUL', 0, 3, 5, now() - interval '5 days'),
  ('00000000-0000-0000-0000-000000001901', '00000000-0000-0000-0000-000000000019', '122760da-de01-469e-bbda-10fb2804f154', 19, 1901, 'ARS', 'IPS', 2, 0, 5, now() - interval '2 days'),
  ('00000000-0000-0000-0000-000000001902', '00000000-0000-0000-0000-000000000019', '122760da-de01-469e-bbda-10fb2804f154', 19, 1902, 'MCI', 'TOT', 1, 1, 5, now() - interval '17 hours'),
  ('00000000-0000-0000-0000-000000002001', '00000000-0000-0000-0000-000000000020', '122760da-de01-469e-bbda-10fb2804f154', 20, 2001, 'LIV', 'CHE', 0, 0, 1, now() + interval '36 hours'),
  ('00000000-0000-0000-0000-000000002002', '00000000-0000-0000-0000-000000000020', '122760da-de01-469e-bbda-10fb2804f154', 20, 2002, 'NEW', 'AVL', 0, 0, 1, now() + interval '60 hours');

insert into public.fixtures_submissions (user_id, match_id, home_score, away_score, points) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000001901', 2, 0, 9),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000002001', 3, 1, 0),
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000002002', 0, 2, 0),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000002001', 1, 1, 0);

insert into public.fixtures_stats (season_id, user_id, round_number, points, rank, total_points, overall_rank) values
  ('a36f24e7-290a-477a-b456-1faa887460d6', '00000000-0000-0000-0000-0000000000a1', 19, 3, 2, 200, 2),
  ('a36f24e7-290a-477a-b456-1faa887460d6', '00000000-0000-0000-0000-0000000000a2', 19, 9, 1, 300, 1),
  ('122760da-de01-469e-bbda-10fb2804f154', '00000000-0000-0000-0000-0000000000a1', 18, 20, 1, 500, 1),
  ('122760da-de01-469e-bbda-10fb2804f154', '00000000-0000-0000-0000-0000000000a1', 19, 40, 1, 540, 1),
  ('122760da-de01-469e-bbda-10fb2804f154', '00000000-0000-0000-0000-0000000000a2', 19, 10, 2, 410, 2),
  ('122760da-de01-469e-bbda-10fb2804f154', '00000000-0000-0000-0000-0000000000a3', 19, 5, 3, 300, 3),
  ('122760da-de01-469e-bbda-10fb2804f154', '00000000-0000-0000-0000-0000000000a4', 19, 5, 3, 300, 3);

-- Trophies currently show last spring's winner.
insert into public.fixtures_leagues (id, name, defending_champion_pl) values
  ('00000000-0000-0000-0000-00000000001a', 'Clear winner', '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-00000000001b', 'Level on points', null);
insert into private.fixtures_leagues_members (league_id, user_id) values
  ('00000000-0000-0000-0000-00000000001a', '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-00000000001a', '00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-00000000001b', '00000000-0000-0000-0000-0000000000a3'),
  ('00000000-0000-0000-0000-00000000001b', '00000000-0000-0000-0000-0000000000a4');

insert into public.fixtures_main_prizes (rank, name, price, image, link) values
  (1, 'Cepter 55" 4K QLED Google TV', '8.495 kr.', 'https://ik.imagekit.io/dhc3ewhwfu/content/1786786038880_iPu7pnFtXp', 'https://www.power.dk/cepter-55-4k-qled-google-tv-cr55xm6002a-144-hz/p-4106934/?q=Cepter%2055%2522'),
  (2, 'Chef Matteo Crosta 16" pizzaovn', '2.999 kr.', 'https://ik.imagekit.io/dhc3ewhwfu/content/1786786102777_yaANcYFf5e', 'https://www.power.dk/chef-matteo-crosta-16-pizzaovn-gasdrevet/p-2713284/?q=Chef%20matteo'),
  (3, 'FEEL Core Ultra True Wireless', '1.599 kr.', 'https://ik.imagekit.io/dhc3ewhwfu/content/1786786146506_MlKNKYeHl', 'https://www.power.dk/feel-core-ultra-true-wireless-sort/p-4152123/?q=Feel%20pro');

-- Everything the switch may touch, as one comparable value.
create function public.fixtures_state() returns text language sql stable as $$
  select md5(jsonb_build_object(
    'seasons', (select jsonb_agg(to_jsonb(s) - 'created_at' order by s.id) from public.fixtures_seasons s),
    'rounds', (select jsonb_agg(to_jsonb(r) order by r.id) from public.fixtures_rounds r),
    'matches', (select jsonb_agg(to_jsonb(m) order by m.id) from public.fixtures_matches m),
    'guesses', (select jsonb_agg(to_jsonb(g) order by g.user_id, g.match_id) from public.fixtures_submissions g),
    'stats', (select jsonb_agg(to_jsonb(t) order by t.season_id, t.round_number, t.user_id) from public.fixtures_stats t),
    'leagues', (select jsonb_agg(to_jsonb(l) order by l.id) from public.fixtures_leagues l),
    'prizes', (select jsonb_agg(jsonb_build_array(p.rank, p.name, p.price, p.image, p.link) order by p.rank) from public.fixtures_main_prizes p)
  )::text)
$$;
create table public.state_before as
  select public.fixtures_state() as state, (select ends_at from public.fixtures_seasons where active) as season_ends_at;
