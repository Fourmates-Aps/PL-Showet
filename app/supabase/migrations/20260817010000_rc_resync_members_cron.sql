-- Nightly RevenueCat -> profiles.is_member reconciliation.
--
-- Membership is written by the revenuecat-webhook per subscription event; a missed or
-- failed webhook leaves the DB stale (premium in RevenueCat, free in the app). This
-- schedules the rc-resync-members edge function to re-check every user's entitlement and
-- fix any drift.
--
-- Invocation mirrors the project's other scheduled edge calls: pg_cron fires a pg_net
-- POST carrying the service-role Authorization + the X-Cron-Secret that cronGuard checks.
-- (The service-role JWT and this cron secret are already committed in existing migrations
-- / functions — reused here, not newly exposed. Rotating them is a separate follow-up.)
--
-- fullScan=true makes the single POST self-page through all profiles; dryRun=false applies
-- the changes; downgrade=true also clears is_member for users RC no longer shows as active
-- (safe for legacy members — their access is the separate is_legacy_member column). If you
-- keep members comped directly in the DB (not via a RevenueCat entitlement), set
-- downgrade=false here so the nightly job never strips them.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Idempotent: drop any prior definition before (re)scheduling so re-running is safe.
select cron.unschedule(jobid) from cron.job where jobname = 'rc-resync-members-nightly';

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
    body := jsonb_build_object('dryRun', false, 'fullScan', true, 'downgrade', true, 'limit', 1000),
    timeout_milliseconds := 5000
  );
  $$
);
