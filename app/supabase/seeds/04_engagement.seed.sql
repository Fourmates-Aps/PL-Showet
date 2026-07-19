-- PL Showet test data — draws, support, feedback, notification logs.
--
-- Depends on 02_users.seed.sql. draws/support/feedback rows are removed by the
-- user cascade in 02; notifications_logs has no FK, so it is marked and cleaned
-- explicitly here.

begin;

-- ---------------------------------------------------------------------------
-- draws — populated in production by private.draw_winner(), which only ever
-- picks members. Mirror that: members/legacy members only.
-- Rows newer than 3 days show an orange badge in the admin draws table.
-- ---------------------------------------------------------------------------

insert into public.draws (user_id, type, email, created_at)
select
  p.id,
  (case when s.n % 5 = 0 then 'Monthly' else 'Weekly' end)::public."DrawType",
  p.email,
  now() - ((s.rn - 1) * interval '2 days')
from (
  select
    p.*,
    ('x' || substr(p.id::text, 25, 12))::bit(48)::bigint as n,
    row_number() over (order by p.id) as rn
  from public.profiles p
  join auth.users u on u.id = p.id
  where u.email like '%@seed.plshowet.test'
    and (p.is_member or p.is_legacy_member)
) p
cross join lateral (select p.n, p.rn) s
where s.rn <= 24;

-- ---------------------------------------------------------------------------
-- support — written in production by the contact-support edge function
-- ---------------------------------------------------------------------------

insert into public.support (user_id, message, type, created_at)
select
  p.id,
  (array[
    'Jeg kan ikke afgive mit bud på rundens kampe — knappen reagerer ikke.',
    'Hvornår kommer der nye afsnit i Klubhuset?',
    'Min venneliga vises ikke længere i oversigten.',
    'Jeg har betalt for medlemskab men får stadig reklamer.',
    'Appen crasher når jeg åbner en podcast på iOS 18.',
    'Kan I ændre mit favorithold? Jeg valgte forkert ved oprettelsen.'
  ])[1 + (s.rn % 6)],
  (case when s.rn % 3 = 0 then 'technical' else 'general' end)::public."SupportType",
  now() - ((s.rn * 9) * interval '1 hour')
from (
  select p.*, row_number() over (order by p.id desc) as rn
  from public.profiles p
  join auth.users u on u.id = p.id
  where u.email like '%@seed.plshowet.test'
) p
cross join lateral (select p.rn) s
where s.rn <= 18;

-- ---------------------------------------------------------------------------
-- feedback
-- ---------------------------------------------------------------------------

insert into public.feedback (user_id, message, allow_contact, did_contact, created_at)
select
  p.id,
  (array[
    'Fedt show — bliv ved med det!',
    'Tipkonkurrencen er blevet meget bedre efter opdateringen.',
    'Kunne I lave en mørk tilstand?',
    'Savner flere afsnit om Championship.'
  ])[1 + (s.rn % 4)],
  (s.rn % 2 = 0),
  (s.rn % 6 = 0),
  now() - ((s.rn * 31) * interval '1 hour')
from (
  select p.*, row_number() over (order by p.id) as rn
  from public.profiles p
  join auth.users u on u.id = p.id
  where u.email like '%@seed.plshowet.test'
) p
cross join lateral (select p.rn) s
where s.rn <= 12;

-- ---------------------------------------------------------------------------
-- notifications_logs — written by the Expo push edge functions, read by the
-- admin notifications table. Marked with payload->>'seed' for cleanup.
-- ---------------------------------------------------------------------------

delete from public.notifications_logs where payload->>'seed' = 'true';

insert into public.notifications_logs (created_at, payload, sent, errors, type)
select
  now() - (n * interval '18 hours'),
  jsonb_build_object(
    'seed', 'true',
    'items', jsonb_build_array(
      jsonb_build_object(
        'to',    'ExponentPushToken[seed-example-' || n || ']',
        'title', (array['Nyt afsnit er landet', 'Deadline om 1 time', 'Ny runde er åben',
                        'Du fik 9 point!', 'Rundens opsamling'])[1 + (n % 5)],
        'body',  (array['Lyt med i det nye afsnit af PL Showet.',
                        'Husk at afgive dit bud inden kampstart.',
                        'Runde ' || (1 + (n % 13)) || ' er nu åben for bud.',
                        'Du ramte det præcise resultat i rundens kamp.',
                        'Se hvordan du klarede dig i runden.'])[1 + (n % 5)],
        'data',  jsonb_build_object('url', '/fixtures', 'round', 1 + (n % 13))
      )
    )
  ),
  (180 + ((n * 37) % 140))::numeric,
  ((n * 3) % 7)::numeric,
  (array['new_episode', 'fixtures_deadline', 'fixtures_new_round',
         'fixtures_correct_result', 'fixtures_round_summary'])[1 + (n % 5)]
from generate_series(1, 20) as n;

commit;
