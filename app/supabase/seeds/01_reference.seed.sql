-- PL Showet test data — reference/content tables.
--
-- Synthetic data for local development while production DB access is
-- unavailable. Safe to re-run: every statement is idempotent and scoped to
-- seeded rows only (content/promotions are matched by a "seed-" marker).
--
-- Load order matters — see 02_users, 03_fixtures, 04_engagement.

begin;

-- ---------------------------------------------------------------------------
-- config — one row per environment, read by expo-app utils/useConfig.ts
-- ---------------------------------------------------------------------------

insert into public.config (
  environment,
  "shouldDisplayFixtures",
  "minimumRequiredVersion",
  "isInAppPurchasesEnabled",
  "shouldDisplayFixturesStatOverview",
  "minimumRecommendedVersion",
  "shouldDisplayHighlights",
  "isNotificationsEnabled",
  "shouldDisplayProfileSubmissions",
  "isContactSupportEnabled"
)
values
  ('Development', true, '2.0.0', true, true, null,    true, true, true, true),
  ('Staging',     true, '2.0.0', true, true, '2.1.0', true, true, true, true),
  ('Production',  true, '2.0.0', true, true, '2.1.0', true, true, true, true)
on conflict (environment) do update set
  "shouldDisplayFixtures"             = excluded."shouldDisplayFixtures",
  "minimumRequiredVersion"            = excluded."minimumRequiredVersion",
  "isInAppPurchasesEnabled"           = excluded."isInAppPurchasesEnabled",
  "shouldDisplayFixturesStatOverview" = excluded."shouldDisplayFixturesStatOverview",
  "minimumRecommendedVersion"         = excluded."minimumRecommendedVersion",
  "shouldDisplayHighlights"           = excluded."shouldDisplayHighlights",
  "isNotificationsEnabled"            = excluded."isNotificationsEnabled",
  "shouldDisplayProfileSubmissions"   = excluded."shouldDisplayProfileSubmissions",
  "isContactSupportEnabled"           = excluded."isContactSupportEnabled";

-- ---------------------------------------------------------------------------
-- collections — content.collection is a text FK onto collections.id
-- ---------------------------------------------------------------------------

insert into public.collections (id, name, description, image, featured, message, blurhash)
values
  ('pl-showet',   'PL Showet',      'Det ugentlige show om alt hvad der rører sig i Premier League.', '/images/app/episode-1.webp',                     true,  null, 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'),
  ('klubhuset',   'Klubhuset',      'Hyggesnak, holdninger og hot takes fra klubhuset.',              '/images/app/daniel.jpg',                         false, null, 'LKO2?U%2Tw=w]~RBVZRi};RPxuwH'),
  ('on-tour',     'On Tour',        'Vi tager på stadion — reportager fra Englands bedste baner.',    '/images/app/on-tour.jpg',                        false, null, 'LGF5]+Yk^6#M@-5c,1J5@[or[Q6.'),
  ('universet',   'PL Universet',   'De store historier, de små detaljer og alt derimellem.',          '/images/app/community-shield.png',               false, null, 'L6PZfSi_.AyE_3t7t7R**0o#DgR4'),
  ('transfer',    'Transfervindue', 'Rygter, deadline day og alt det vi ikke kan lade være med.',      '/images/app/2025-08-14-transfer-showet.jpeg',    false, 'Nye afsnit hver fredag', 'LKN]Rv%2Tw=w]~RBVZRi};RPxuwH')
on conflict (id) do update set
  name        = excluded.name,
  description = excluded.description,
  image       = excluded.image,
  featured    = excluded.featured,
  message     = excluded.message,
  blurhash    = excluded.blurhash;

-- ---------------------------------------------------------------------------
-- content — 52 rows: episodes across collections + standalone highlights
-- ---------------------------------------------------------------------------

delete from public.content where playback_id like 'seed-%';

-- 40 podcast/video episodes, newest first, ~1 per week going back.
insert into public.content (
  created_at, type, playback_id, title, description, image, collection,
  episode, duration, featured, hidden, published, season, content_type,
  orientation, premium, blurhash, video_playback_id, tag
)
select
  now() - ((n - 1) * interval '7 days')                                  as created_at,
  'Episode'::public."DisplayType"                                        as type,
  'seed-ep-' || lpad(n::text, 3, '0')                                    as playback_id,
  (array[
    'Vi skal snakke om den VAR-beslutning',
    'Er det nu Arsenal knækker?',
    'Deadline day: hvem vandt vinduet?',
    'Den bedste kamp i år — indtil videre',
    'Hvorfor kan City ikke score?',
    'United og de evige spørgsmål',
    'Liverpool i topform',
    'Nordjyllands svar på Premier League'
  ])[1 + (n % 8)] || ' — afsnit ' || n                                   as title,
  'Vi tager en tur gennem rundens kampe, de store snakkepunkter og lytternes spørgsmål.' as description,
  -- Real bundled artwork served by the web app at /images/app/* (always loads,
  -- no external CDN). Cycled so the feed looks populated with test data.
  (array[
    '/images/app/runde-23.jpg','/images/app/runde-24.jpg','/images/app/runde-25.jpg',
    '/images/app/runde-26.jpg','/images/app/runde-27.jpg','/images/app/runde-28.jpg',
    '/images/app/runde-29.jpg','/images/app/runde-30.jpg','/images/app/runde-31.jpg',
    '/images/app/episode-1.webp','/images/app/on-tour.jpg','/images/app/community-shield.png',
    '/images/app/2025-08-14-transfer-showet.jpeg','/images/app/2025-08-21-transfer-showet-2.png',
    '/images/app/2025-08-28-transfer-showet-3.png','/images/app/2025-11-09-special.png',
    '/images/app/become-member-2.jpg','/images/app/daniel.jpg'
  ])[1 + (n % 18)] as image,
  (array['pl-showet', 'pl-showet', 'pl-showet', 'klubhuset', 'on-tour', 'universet', 'transfer'])[1 + (n % 7)] as collection,
  (40 - n + 1)                                                           as episode,
  (2100 + ((n * 137) % 1800))::smallint                                  as duration,
  (n = 1)                                                                as featured,
  false                                                                  as hidden,
  true                                                                   as published,
  2026                                                                   as season,
  (case when n % 3 = 0 then 'Video' else 'Audio' end)::public."ContentType" as content_type,
  'Landscape'::public."Orientation"                                      as orientation,
  (n % 4 = 0)                                                            as premium,
  'LEHV6nWB2yk8pyo0adR*.7kCMdnj'                                         as blurhash,
  case when n % 3 = 0 then 'seed-vid-' || lpad(n::text, 3, '0') else null end as video_playback_id,
  'Runde ' || greatest(1, 13 - ((n - 1) / 3))                            as tag
from generate_series(1, 40) as n;

-- 12 short-form highlights (portrait, unpublished ones included on purpose so
-- the admin content table has something to publish).
insert into public.content (
  created_at, type, playback_id, title, description, image, collection,
  episode, duration, featured, hidden, published, season, content_type,
  orientation, premium, blurhash, video_playback_id, tag
)
select
  now() - ((n - 1) * interval '2 days')                                  as created_at,
  'Highlight'::public."DisplayType"                                      as type,
  'seed-hl-' || lpad(n::text, 3, '0')                                    as playback_id,
  (array[
    'Ugens redning',
    'Det mål!',
    'Reaktionen på sidelinjen',
    'Tre ting vi lærte'
  ])[1 + (n % 4)] || ' #' || n                                           as title,
  null                                                                   as description,
  (array[
    '/images/app/runde-23.jpg','/images/app/runde-25.jpg','/images/app/runde-27.jpg',
    '/images/app/runde-29.jpg','/images/app/runde-31.jpg','/images/app/community-shield.png',
    '/images/app/on-tour.jpg','/images/app/2025-11-09-special.png','/images/app/episode-1.webp'
  ])[1 + (n % 9)] as image,
  null                                                                   as collection,
  null                                                                   as episode,
  (25 + ((n * 7) % 60))::smallint                                        as duration,
  false                                                                  as featured,
  (n % 11 = 0)                                                           as hidden,
  (n % 6 <> 0)                                                           as published,
  2026                                                                   as season,
  'Video'::public."ContentType"                                          as content_type,
  'Portrait'::public."Orientation"                                       as orientation,
  false                                                                  as premium,
  'L6PZfSi_.AyE_3t7t7R**0o#DgR4'                                         as blurhash,
  null                                                                   as video_playback_id,
  null                                                                   as tag
from generate_series(1, 12) as n;

-- ---------------------------------------------------------------------------
-- promotions — injected into the content feed at index 2 and 7 for non-members
-- ---------------------------------------------------------------------------

delete from public.promotions where href like 'https://seed.plshowet.test/%';

insert into public.promotions (title, description, image, href, show_to_non_members, show_to_members)
values
  ('Bliv medlem af PL Klubben',
   'Få adgang til tipkonkurrencen, venneligaer og alle afsnit uden reklamer.',
   '/images/app/become-member-2.jpg',
   'https://seed.plshowet.test/plklubben',
   true, false),
  ('Nyt merch i butikken',
   'Efterårets kollektion er landet — kun for medlemmer i denne uge.',
   '/images/app/prize1.png',
   'https://seed.plshowet.test/shop',
   true, true);

commit;
