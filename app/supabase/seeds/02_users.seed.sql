-- PL Showet test data — users, profiles, subscriptions, follows.
--
-- Creates 500 synthetic accounts. All seeded rows are marked two ways:
--   * email  ends with @seed.plshowet.test
--   * id     is 00000000-0000-4000-8000-<n>
-- Nothing outside those markers is touched, so real local accounts survive.
--
-- Every seeded user's password is: Password123!
--
-- public.handle_new_user() fires on auth.users INSERT and creates the matching
-- public.profiles, public.notifications and private.emails rows, so those are
-- backfilled by UPDATE rather than inserted directly.

begin;

-- ---------------------------------------------------------------------------
-- Clean up previous seed runs.
-- Deleting auth.users cascades to profiles -> submissions, stats, follows,
-- leagues, draws, support, notifications. private.emails has no FK, so it goes
-- first, explicitly.
-- ---------------------------------------------------------------------------

delete from private.emails where address like '%@seed.plshowet.test';
delete from auth.users where email like '%@seed.plshowet.test';

-- Orphaned seeded profiles: rows whose auth.users parent no longer exists.
-- This happens when a database is migrated public/private-schema-only (the
-- auth schema is left behind), which leaves profiles with nothing to cascade
-- from. Without this, handle_new_user() collides on profiles_pkey when the
-- inserts below recreate the same deterministic ids.
--
-- Scoped to seed markers only, so genuine accounts are never touched.
delete from public.profiles p
where (
        p.email like '%@seed.plshowet.test'
        or p.id::text like '00000000-0000-4000-8000-%'
      )
  and not exists (select 1 from auth.users u where u.id = p.id);

-- ---------------------------------------------------------------------------
-- auth.users + auth.identities
-- ---------------------------------------------------------------------------

with params as (
  -- bcrypt is deliberately slow; hash once and reuse for all 500 rows.
  select extensions.crypt('Password123!', extensions.gen_salt('bf', 10)) as pw
),
people as (
  select
    n,
    ('00000000-0000-4000-8000-' || lpad(to_hex(n), 12, '0'))::uuid as id,
    'seed' || lpad(n::text, 4, '0') || '@seed.plshowet.test'       as email,
    (array['Morten','Anders','Jens','Lars','Peter','Søren','Mads','Niels','Henrik','Thomas',
           'Christian','Martin','Jakob','Rasmus','Mikkel','Frederik','Kasper','Simon','Emil','Oliver',
           'Mette','Anne','Kirsten','Hanne','Susanne','Camilla','Louise','Maria','Ida','Freja',
           'Sofie','Emma','Laura','Julie','Cecilie','Amalie','Sara','Signe','Line','Katrine'
          ])[1 + (n % 40)] as first_name,
    (array['Nielsen','Jensen','Hansen','Pedersen','Andersen','Christensen','Larsen','Sørensen',
           'Rasmussen','Jørgensen','Petersen','Madsen','Kristensen','Olsen','Thomsen',
           'Christiansen','Poulsen','Johansen','Møller','Mortensen'
          ])[1 + ((n * 7) % 20)] as last_name
  from generate_series(1, 50) as n
)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change, email_change_token_new,
  is_sso_user, is_anonymous
)
select
  '00000000-0000-0000-0000-000000000000',
  p.id,
  'authenticated',
  'authenticated',
  p.email,
  params.pw,
  now() - ((50 - p.n) * interval '12 hours'),
  now() - ((50 - p.n) * interval '12 hours'),
  now() - ((50 - p.n) * interval '12 hours'),
  now() - (((p.n * 17) % 240) * interval '1 hour'),
  '{"provider": "email", "providers": ["email"]}'::jsonb,
  jsonb_build_object(
    'sub',            p.id::text,
    'email',          p.email,
    'email_verified', true,
    'phone_verified', false,
    'full_name',      p.first_name || ' ' || p.last_name
  ),
  '', '', '', '',
  false,
  false
from people p
cross join params;

insert into auth.identities (provider, provider_id, user_id, identity_data, last_sign_in_at, created_at, updated_at)
select
  'email',
  u.id::text,
  u.id,
  jsonb_build_object(
    'sub',            u.id::text,
    'email',          u.email,
    'email_verified', false,
    'phone_verified', false
  ),
  u.created_at,
  u.created_at,
  u.created_at
from auth.users u
where u.email like '%@seed.plshowet.test';

-- ---------------------------------------------------------------------------
-- profiles — created by handle_new_user() with (id, full_name, avatar_url).
-- full_name is already set from raw_user_meta_data, and trg_set_public_name has
-- derived public_name from it, so only the remaining columns need filling.
--
-- avatar_url is left NULL on purpose: the avatars storage bucket has no seeded
-- objects, and the app falls back to initials from public_name.
-- ---------------------------------------------------------------------------

update public.profiles p
set
  username   = lower(
                 regexp_replace(split_part(p.full_name, ' ', 1), '[^a-zA-Z]', '', 'g')
               ) || s.n::text,
  email      = u.email,
  fan_of     = (array[
                 'LIV','MUN','ARS','CHE','MCI','TOT','LIV','MUN','ARS','LIV',
                 'MUN','NEW','EVE','WHU','AVL','BHA','CRY','NFO','BRE','FUL',
                 'WOL','BOU','LEE','SUN','BUR','LEI','SOU'
               ]::public."Club"[])[1 + (s.n % 27)],
  birth_year = (1960 + (s.n % 45))::smallint,
  fan_since  = (1990 + (s.n % 33))::smallint,
  -- ~25% members, ~7% legacy members, no overlap.
  is_member        = (s.n % 4 = 0),
  is_legacy_member = (s.n % 4 <> 0 and s.n % 14 = 0),
  created_at = u.created_at,
  updated_at = u.created_at
from auth.users u
join lateral (
  select ('x' || substr(u.id::text, 25, 12))::bit(48)::bigint as n
) s on true
where p.id = u.id
  and u.email like '%@seed.plshowet.test';

-- ---------------------------------------------------------------------------
-- notifications — created by handle_new_user() with defaults.
-- Give ~65% of users a push token so the admin notification stats have shape.
-- ---------------------------------------------------------------------------

update public.notifications nt
set
  expo_push_tokens = array['ExponentPushToken[seed-' || substr(nt.user_id::text, 25, 12) || ']'],
  promotional                 = (('x' || substr(nt.user_id::text, 25, 12))::bit(48)::bigint % 5 <> 0),
  new_episode                 = (('x' || substr(nt.user_id::text, 25, 12))::bit(48)::bigint % 7 <> 0),
  fixtures_new_round          = (('x' || substr(nt.user_id::text, 25, 12))::bit(48)::bigint % 3 <> 0),
  fixtures_deadline           = (('x' || substr(nt.user_id::text, 25, 12))::bit(48)::bigint % 4 <> 0),
  fixtures_before_match_start = (('x' || substr(nt.user_id::text, 25, 12))::bit(48)::bigint % 6 = 0),
  fixtures_correct_result     = (('x' || substr(nt.user_id::text, 25, 12))::bit(48)::bigint % 3 <> 0),
  fixtures_round_summary      = (('x' || substr(nt.user_id::text, 25, 12))::bit(48)::bigint % 5 <> 0)
from auth.users u
where nt.user_id = u.id
  and u.email like '%@seed.plshowet.test'
  and (('x' || substr(nt.user_id::text, 25, 12))::bit(48)::bigint % 20) < 13;

-- ---------------------------------------------------------------------------
-- subscriptions (RevenueCat) — one per is_member profile
-- ---------------------------------------------------------------------------

insert into public.subscriptions (
  user_id, revenuecat_user_id, original_app_user_id, first_seen, management_url,
  status, current_product_id, current_store, current_period_start,
  current_period_end, cancel_at_period_end, is_sandbox, ownership_type,
  created_at, updated_at
)
select
  p.id,
  'rc_' || substr(p.id::text, 25, 12),
  p.id::text,
  p.created_at,
  'https://apps.apple.com/account/subscriptions',
  case when (s.n % 17 = 0) then 'billing_issue' else 'active' end,
  case when (s.n % 3 = 0) then 'pl_klubben_annual' else 'pl_klubben_monthly' end,
  case when (s.n % 2 = 0) then 'app_store' else 'play_store' end,
  date_trunc('day', now()) - ((s.n % 28) * interval '1 day'),
  date_trunc('day', now()) + ((30 - (s.n % 28)) * interval '1 day'),
  (s.n % 11 = 0),
  true,
  'PURCHASED',
  p.created_at,
  now()
from public.profiles p
join auth.users u on u.id = p.id
join lateral (select ('x' || substr(p.id::text, 25, 12))::bit(48)::bigint as n) s on true
where u.email like '%@seed.plshowet.test'
  and p.is_member
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- legacy_subscriptions (Reepay) — one per is_legacy_member profile
-- ---------------------------------------------------------------------------

insert into public.legacy_subscriptions (
  user_id, payment_id, payment_method, customer_id, subscription_id, amount,
  first_period_start_date, next_period_start_date, renewals, start_date, state
)
select
  p.id,
  'pay_' || substr(p.id::text, 25, 12),
  'card',
  'cust_' || substr(p.id::text, 25, 12),
  'sub_' || substr(p.id::text, 25, 12),
  49.00,
  (date_trunc('day', now()) - ((s.n % 400 + 60) * interval '1 day'))::date,
  (date_trunc('day', now()) + ((30 - (s.n % 28)) * interval '1 day'))::date,
  ((s.n % 400 + 60) / 30)::numeric,
  (date_trunc('day', now()) - ((s.n % 400 + 60) * interval '1 day'))::date,
  'active'
from public.profiles p
join auth.users u on u.id = p.id
join lateral (select ('x' || substr(p.id::text, 25, 12))::bit(48)::bigint as n) s on true
where u.email like '%@seed.plshowet.test'
  and p.is_legacy_member
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- follows — each user follows 4 others at fixed offsets (deterministic,
-- self-follow impossible, no duplicates). ~2000 edges.
-- profiles.followers/following are NOT trigger-maintained any more
-- (trg_follow_counts was dropped), so recalculate explicitly afterwards.
-- ---------------------------------------------------------------------------

insert into public.follows (follower_id, following_id, created_at)
select distinct
  ('00000000-0000-4000-8000-' || lpad(to_hex(n), 12, '0'))::uuid,
  ('00000000-0000-4000-8000-' || lpad(to_hex(1 + ((n + off) % 50)), 12, '0'))::uuid,
  now() - ((n % 90) * interval '1 day')
from generate_series(1, 50) as n
cross join unnest(array[1, 7, 13, 29]) as off
where 1 + ((n + off) % 50) <> n
on conflict (follower_id, following_id) do nothing;

select public.recalculate_follow_counts();

commit;
