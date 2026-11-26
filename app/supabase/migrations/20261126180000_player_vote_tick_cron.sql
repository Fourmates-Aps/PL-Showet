-- Player of the Week — schedule the automation tick every 30 min: auto-open a
-- round once every match has concluded, auto-close a vote after its 24h window.
-- cron.schedule upserts by job name, so re-running is safe.
--
-- BEFORE APPLYING: replace the two placeholders below with the SAME values used
-- in supabase/migrations/20260817010000_rc_resync_members_cron.sql
--   <SERVICE_ROLE_BEARER>  -> that migration's Authorization 'Bearer eyJ...' value
--   <CRON_SECRET>          -> that migration's 'X-Cron-Secret' value

do $$
begin
  perform cron.unschedule('player-vote-tick');
exception
  when others then null;
end $$;

select cron.schedule(
  'player-vote-tick',
  '*/30 * * * *',
  $$
  select net.http_post(
    url := 'https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/fixtures-player-vote-tick',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <SERVICE_ROLE_BEARER>',
      'X-Cron-Secret', '<CRON_SECRET>'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
  $$
);
