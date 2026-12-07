-- Fixtures guesses: never lose a whole batch because ONE match has kicked off.
--
-- The app saves a user's guesses for a round in a single upsert. RLS only accepts
-- a row when its match is NOT_STARTED (state = 1) and kickoff is still ahead, so
-- one stale row in the batch — a match that kicked off a minute ago while the
-- live-score job hadn't flipped its state yet, or a postponed/TBA match the app
-- still treated as open — raised an RLS violation and Postgres rolled back the
-- ENTIRE upsert. Users saw "can't send my guesses" and lost the later matches'
-- picks too.
--
-- This BEFORE trigger drops only the closed rows (RETURN NULL skips that row
-- without an error), so the rest of the batch saves. RLS stays as the authority.
-- It fixes every installed app version immediately, no app update needed.
--
-- Same caller convention as ignore_points_upsert: only app users' writes are
-- filtered; scoring (service_role), admin corrections and SQL pass through.
-- Idempotent.

create or replace function public.skip_closed_match_submission()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  if not exists (
    select 1
    from public.fixtures_matches m
    where m.id = new.match_id
      and m.state = 1
      and m.starts_at > now()
  ) then
    return null; -- skip just this row; the rest of the batch still saves
  end if;

  return new;
end;
$$;

-- "aa_" so it fires before ignore_points_upsert_trigger (BEFORE row triggers run
-- in name order, and a NULL return stops the chain for that row).
drop trigger if exists aa_skip_closed_match_submission on public.fixtures_submissions;
create trigger aa_skip_closed_match_submission
  before insert or update on public.fixtures_submissions
  for each row execute function public.skip_closed_match_submission();
