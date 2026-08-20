-- Admin-managed clubs.
--
-- Until now a club existed in three places at once: a hard-coded map in the app,
-- a second copy in the admin panel, and the `Club` Postgres enum constraining
-- profiles.fan_of. Changing a colour meant editing two files and shipping an app
-- release; adding a club meant a migration, and enum values can never be removed.
--
-- This makes public.clubs the single source of truth so the admin panel can add
-- and recolour teams without a developer. It also unblocks two standing gaps:
-- the missing Championship sides in the favourite-team picker, and QPR/Millwall
-- being invisible on the Rejser page.
--
-- ORDER MATTERS. fan_of is converted from the enum to text BEFORE the enum is
-- dropped, and the view that depends on it is rebuilt in between.

-- ── 1. The table ────────────────────────────────────────────────────────────
create table if not exists public.clubs (
  -- The three-letter code the whole app already keys on (ARS, LIV …). Kept as
  -- the primary key so existing profiles.fan_of values map across untouched.
  code               text primary key,
  name               text not null,
  long_name          text not null,
  -- Groups the favourite-team picker. Null = shown but ungrouped.
  league             text check (league in ('premier_league', 'championship')),
  -- Card gradient, as two stops. Stored separately rather than as an array so
  -- the admin form is two colour inputs and not JSON editing.
  background_from    text not null,
  background_to      text not null,
  foreground         text not null,
  submission         text,
  background_opacity numeric,
  -- Controls ordering in the picker; leaves room to insert between clubs.
  sort_order         integer not null default 0,
  -- Soft-delete. A club a user already supports must never simply vanish, so
  -- retiring one hides it from the picker while existing profiles keep working.
  active             boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

comment on table public.clubs is
  'Admin-managed clubs. Single source of truth for club names and brand colours; replaces the hard-coded maps in the app and admin panel.';
comment on column public.clubs.active is
  'False hides the club from pickers without breaking profiles that already reference it.';

-- ── 2. Seed from the colours the app ships today ────────────────────────────
-- Generated from apps/expo-app/types/club.ts so nothing shifts visually.
-- `name` is the short label shown in the favourite-team picker and in messages
-- like "<club> har fået endnu et medlem"; `long_name` is the full club name used
-- on profiles. The short names here are the ones the product owner chose for the
-- picker ("Man Utd", not "Man United") — admins can now change them.
insert into public.clubs
  (code, name, long_name, league, background_from, background_to, foreground, submission, background_opacity, sort_order)
values
  ('ARS', 'Arsenal', 'Arsenal', 'premier_league', '#EF0107', '#ED5055', '#FAF9FB', '#a70106', 0.3, 0),
  ('AVL', 'Aston Villa', 'Aston Villa', 'premier_league', '#3D0020', '#670E36', '#95BFE8', '#3d0020', 0.3, 10),
  ('BOU', 'Bournemouth', 'Bournemouth', 'premier_league', '#420506', '#C20F12', '#FAF9FB', '#420506ee', 0.2, 20),
  ('BRE', 'Brentford', 'Brentford', 'premier_league', '#C10B11', '#F54D52', '#FAF9FB', '#88070b', 0.175, 30),
  ('BHA', 'Brighton', 'Brighton & Hove Albion', 'premier_league', '#003A73', '#0154A4', '#FAF9FB', '#003a73', 0.35, 40),
  ('BUR', 'Burnley', 'Burnley', 'championship', '#6C1D45', '#BB1166', '#D0EEF9', null, 0.175, 50),
  ('CHE', 'Chelsea', 'Chelsea', 'premier_league', '#001C8C', '#0A2FC0', '#FCE300', '#001c8c', 0.2, 60),
  ('CRY', 'Crystal Palace', 'Crystal Palace', 'premier_league', '#C4122E', '#AF1963', '#FAF9FB', null, 0.075, 70),
  ('EVE', 'Everton', 'Everton', 'premier_league', '#003399', '#0050EF', '#FAF9FB', null, 0.12, 80),
  ('FUL', 'Fulham', 'Fulham', 'premier_league', '#C7C7C7', '#FCFCFC', '#241F20', '#ada8ad', 1, 90),
  ('IPS', 'Ipswich', 'Ipswich Town', 'premier_league', '#183F6B', '#2461A1', '#FAF9FB', null, 0.15, 100),
  ('LEE', 'Leeds', 'Leeds United', 'premier_league', '#E2E9F3', '#ECEEF1', '#1D428A', '#aab2ca', 0.95, 110),
  ('LEI', 'Leicester', 'Leicester City', 'championship', '#003399', '#0050EF', '#FAF9FB', null, 0.12, 120),
  ('LIV', 'Liverpool', 'Liverpool', 'premier_league', '#6A0A1E', '#930926', '#FAF9FB', '#5a0016', 0.45, 130),
  ('LUT', 'Luton', 'Luton Town', 'championship', '#C7CAD6', '#D2D4DE', '#132257', null, 1, 140),
  ('MCI', 'Man City', 'Manchester City', 'premier_league', '#6CABDD', '#79B3E3', '#FAF9FB', '#2e7fc2', 0.35, 150),
  ('MUN', 'Man Utd', 'Manchester United', 'premier_league', '#760505', '#B50303', '#FAF9FB', '#530303', 0.2, 160),
  ('NEW', 'Newcastle', 'Newcastle United', 'premier_league', '#000000', '#171717', '#FAF9FB', null, 0.55, 170),
  ('NFO', 'Nott Forest', 'Nottingham Forest', 'premier_league', '#ED0105', '#FE060A', '#FAF9FB', '#7e0103', 0.25, 180),
  ('SHU', 'Sheffield Utd', 'Sheffield United', 'championship', '#C7CAD6', '#D2D4DE', '#132257', null, 1, 190),
  ('SOU', 'Southampton', 'Southampton', 'championship', '#D71920', '#E02D30', '#FAF9FB', null, 0.15, 200),
  ('STO', 'Stoke', 'Stoke City', 'championship', '#003399', '#0050EF', '#FAF9FB', null, 0.12, 210),
  ('SUN', 'Sunderland', 'Sunderland', 'premier_league', '#EB172B', '#EF2F42', '#FAF9FB', '#990514', 0.2, 220),
  ('TOT', 'Tottenham', 'Tottenham Hotspur', 'premier_league', '#C7CAD6', '#FCFCFE', '#132257', '#a1a9c4', 1, 230),
  ('WAT', 'Watford', 'Watford', 'championship', '#003399', '#0050EF', '#FAF9FB', null, 0.12, 240),
  ('WHU', 'West Ham', 'West Ham United', 'championship', '#920232', '#B0174A', '#BAE6F6', '#55011d', 0.15, 250),
  ('WOL', 'Wolves', 'Wolverhampton Wanderers', 'championship', '#E3A302', '#ECA902', '#231F20', '#ad7c00', 0.25, 260),
  ('COV', 'Coventry', 'Coventry City', 'premier_league', '#0179AE', '#12A6E0', '#16284A', '#0179ae', 0.35, 270),
  ('HUL', 'Hull', 'Hull City', 'premier_league', '#F5A216', '#F7B547', '#000000', '#b9770a', 0.3, 280)
on conflict (code) do nothing;

-- ── 3. Move profiles.fan_of off the enum ────────────────────────────────────
-- The enum is what stops an admin adding a club, so it has to go. Every existing
-- value is already a valid clubs.code (the seed above came from the same list),
-- so the cast is lossless. ~11k rows.
--
-- The view has to be dropped first: it selects fan_of, so Postgres refuses to
-- alter the column type underneath it.
drop view if exists public.admin_stats_profiles_fan_of;

alter table public.profiles
  alter column fan_of type text using fan_of::text;

-- Referential integrity, but deliberately NOT ON DELETE CASCADE: deleting a club
-- must never delete or silently blank a user's profile. Retire clubs with
-- active = false instead; this constraint then blocks a hard delete while anyone
-- still supports them, which is the safe failure.
alter table public.profiles
  add constraint profiles_fan_of_fkey
  foreign key (fan_of) references public.clubs (code)
  on update cascade
  on delete restrict;

-- Rebuild the view on the text column. Same shape as before, so the admin
-- dashboard's fan-distribution chart keeps working unchanged.
create view public.admin_stats_profiles_fan_of as
  select
    p.fan_of as club,
    count(*)::bigint as total_profiles
  from public.profiles p
  where p.fan_of is not null
  group by p.fan_of
  order by p.fan_of;

grant select on public.admin_stats_profiles_fan_of to anon, authenticated, service_role;

-- The enum is now unreferenced.
drop type if exists public."Club";

-- ── 4. Access ───────────────────────────────────────────────────────────────
alter table public.clubs enable row level security;

-- Club names and colours are public-facing branding: the landing page and the
-- signed-out club picker both need them, so reads are open to everyone.
create policy "Clubs are viewable by everyone"
  on public.clubs for select
  using (true);

-- Writes are admin-only. The admin panel authenticates with Clerk, not Supabase
-- auth, and reaches the database through service-role API routes — so no policy
-- grants write access to app users at all.
revoke insert, update, delete on public.clubs from anon, authenticated;
grant select on public.clubs to anon, authenticated;
grant all on public.clubs to service_role;

create index if not exists clubs_active_sort_idx on public.clubs (active, sort_order);
