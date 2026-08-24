-- Admins now schedule each prize draw at any date/time they choose (the admin
-- panel writes it to prizes.draw_time). execute_due_draws() already draws any
-- prize whose draw_time <= now(); it just needs to be *checked* often enough.
--
-- The original schedule only ran Mondays 10:00/11:00 UTC, so an admin-chosen time
-- on any other day/hour would never fire. Replace it with an every-5-minutes tick
-- so a scheduled draw fires within ~5 minutes of its chosen moment. The function
-- is a cheap, indexed, gated query (prizes_status_draw_time_idx), so a tick with
-- nothing due is a no-op. 5 min (not every minute) keeps the idle load low.

create extension if not exists pg_cron;

-- Drop the old Monday-only job if it exists (unschedule raises when it doesn't,
-- so swallow that), then (re)create it on a 5-minute cadence. cron.schedule
-- upserts by job name, so re-running this migration is safe.
do $$
begin
  perform cron.unschedule('execute-due-draws');
exception
  when others then null;
end $$;

select cron.schedule('execute-due-draws', '*/5 * * * *', $$ select public.execute_due_draws(); $$);
