-- QPR and Millwall, back on the Rejser page under Championship.
--
-- WHY THEY DISAPPEARED
-- The Rejser page has no league field of its own — it derives everything from the
-- Travel Sense trip title ("Queens Park Rangers - Bolton") by matching each side's
-- name against the clubs the app knows. buildTravelDeal drops any trip it cannot
-- resolve to an English club:
--
--     const clubCode = homeCode ?? awayCode;
--     if (!clubCode) return null; // not an English-club trip — drop it
--
-- Neither club existed in the app's club list, so every one of their trips was
-- discarded before it reached the page. Checked against the live feed today:
-- 26 Millwall and 27 QPR trips are in it, 46 of them with one of the two as the
-- home team. All 46 come back with this applied.
--
-- Adding them here rather than hard-coding them is the point of the clubs table:
-- matchClubByName builds its candidate names from these rows, and the league
-- bucket comes from `league`, so 'championship' is what puts them in the right
-- filter. Nothing in the app needs changing.
--
-- SIDE EFFECT, deliberate: they also become selectable as a favourite team in the
-- Championship section of the team picker. They are real Championship clubs and
-- the section already exists, so this is the consistent outcome — but it is a
-- visible change beyond Rejser, so it is called out rather than slipped in.

insert into public.clubs
  (code, name, long_name, league, background_from, background_to, foreground, submission, background_opacity, sort_order)
values
  -- sort_order slots them alphabetically inside the Championship group, using the
  -- gaps the original seed deliberately left between clubs:
  --   … LUT 140, [MIL 145], … NFO 180, [QPR 185], SHU 190 …
  ('MIL', 'Millwall', 'Millwall', 'championship', '#001B5E', '#062C86', '#FAF9FB', '#00133f', 0.4, 145),
  ('QPR', 'QPR', 'Queens Park Rangers', 'championship', '#1D5BA4', '#2B72C2', '#FAF9FB', '#14406f', 0.3, 185)
on conflict (code) do nothing;
