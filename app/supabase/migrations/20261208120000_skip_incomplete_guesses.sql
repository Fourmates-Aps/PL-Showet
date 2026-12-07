-- Fixtures guesses: a half-filled guess must not sink the whole batch either.
--
-- home_score/away_score are NOT NULL. When a user typed one score and moved on,
-- the app sent that row with the other score null; Postgres raised a not-null
-- violation and rolled back the ENTIRE upsert — every other guess in the batch
-- was lost too (seen in the logs: Dec 1, 2, 5, 6; one user lost all of round 13).
--
-- Extends skip_closed_match_submission (20261207120000): for app users, a row
-- with a missing score is skipped (RETURN NULL) like a closed match, so the
-- complete guesses still save. Service role / postgres pass through unchanged.
-- Idempotent; the trigger itself is unchanged.

create or replace function public.skip_closed_match_submission()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;

  -- Half-filled guess: can't be stored, so drop just this row.
  if new.home_score is null or new.away_score is null then
    return null;
  end if;

  if not exists (
    select 1
    from public.fixtures_matches m
    where m.id = new.match_id
      and m.state = 1
      and m.starts_at > now()
  ) then
    return null; -- closed match: skip just this row
  end if;

  return new;
end;
$$;
