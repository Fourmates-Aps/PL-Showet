-- Stop the nightly RevenueCat reconcile from auto-downgrading real members.
--
-- Client-reported symptom: 10-20 members lose access every morning around
-- 05:00 Europe/Copenhagen. That is 03:00 UTC in September (CEST, UTC+2) --
-- which is exactly when rc-resync-members-nightly
-- (20260817010000_rc_resync_members_cron.sql) fires, with dryRun=false,
-- fullScan=true, downgrade=true.
--
-- That job re-checks EVERY profile against RevenueCat's API, live, with no
-- human review, and immediately sets is_member=false for anyone RevenueCat's
-- /v1/subscribers/{id} doesn't clearly report as actively entitled.
-- hasActiveEntitlement() (_shared/revenuecat.ts) can't distinguish "genuinely
-- cancelled" from "RevenueCat gave an incomplete/flaky read this one time" --
-- both come back as `false`. That barely matters for the live webhook, which
-- only ever calls it when RevenueCat has already signalled something changed.
-- It matters a lot here: a full, unconditional sweep of ~11k profiles, up to 8
-- requests concurrently, every single night, is exactly the load pattern that
-- produces a small but consistent rate of bad reads -- and each bad read
-- immediately strips a real, paying member with no review and no way back
-- except a fresh purchase/renewal event or the next admin intervention.
--
-- Fix: turn off the automatic downgrade. Automatic upgrade -- this job's
-- original purpose, catching a webhook it missed -- is untouched: a false
-- "not entitled" read can never wrongly grant access, only wrongly revoke it,
-- so removing only the downgrade path removes the entire risk class this
-- symptom describes.
--
-- To revoke a genuinely lapsed member, use the existing admin workflow
-- instead: /dashboard/rc-resync -> specific user ids -> dry run with
-- downgrade on -> a human reviews the list -> apply. The tool already
-- supports exactly that; this migration just stops it from happening
-- automatically and unreviewed at 3am.

do $$
begin
  perform cron.unschedule('rc-resync-members-nightly');
exception
  when others then null;
end $$;

select cron.schedule(
  'rc-resync-members-nightly',
  '0 3 * * *', -- daily at 03:00 UTC
  $$
  select net.http_post(
    url := 'https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/rc-resync-members',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNiY2pkaWJ2eHVqZnBka3FucHN6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MTk0NjMxOCwiZXhwIjoyMDU3NTIyMzE4fQ.J53jpbAFhI5t22aegG3SfUnP3SSuIh30FAIr_vrd9xg',
      'X-Cron-Secret', 'cron_ad74bf81adcf1b19abdbff09ac8061ed1c2a053e1135b5ef0dcb22e338a7f794'
    ),
    body := jsonb_build_object('dryRun', false, 'fullScan', true, 'downgrade', false, 'limit', 1000),
    timeout_milliseconds := 5000
  );
  $$
);
