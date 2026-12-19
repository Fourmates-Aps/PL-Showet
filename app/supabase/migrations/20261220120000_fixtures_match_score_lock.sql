-- Score lock for fixtures matches.
--
-- The `update` edge function now keeps re-checking finished matches against
-- Sportmonks for a few hours after kick-off, so late corrections (VAR, data
-- fixes — e.g. MCI-HUL Dec 2026, stored 3-1, final 2-1) reach scores and points.
-- An admin who corrects a score by hand sets score_locked = true; the update
-- function never touches a locked match again, so Sportmonks cannot overwrite
-- the correction. Idempotent.

alter table public.fixtures_matches
  add column if not exists score_locked boolean not null default false;
