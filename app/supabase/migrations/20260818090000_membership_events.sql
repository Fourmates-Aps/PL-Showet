-- Audit trail for every membership decision made by the revenuecat-webhook.
--
-- Why: profiles.is_member is written only by the webhook, but until now nothing
-- recorded *what* it decided or *whether the row actually changed*. The function
-- returns 200 with its computed value whether the UPDATE touched one row or zero,
-- so a silently-failing write is indistinguishable from a successful one. That
-- blindness is what let ~42 paying customers sit locked out for two weeks in
-- August 2026 without anyone noticing.
--
-- Every webhook invocation now writes one row here, including no-ops. Diagnosing a
-- "I paid but have no access" ticket becomes:
--   select * from membership_events where user_id = '<id>' order by created_at desc;

create table if not exists public.membership_events (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),

  -- RevenueCat's app_user_id, which is the profiles.id for authenticated purchases.
  -- Kept as text (not a FK) so events for unknown/anonymous ids are still recorded
  -- rather than rejected — those are exactly the cases worth seeing.
  user_id       text        not null,
  event_type    text,
  event_id      text,

  -- What we decided, and why.
  is_member     boolean     not null,
  source        text        not null check (source in ('payload', 'api', 'skipped')),
  reason        text,

  -- Did the UPDATE actually change a row? false = the write went nowhere.
  rows_updated  integer     not null default 0,

  -- Raw event, for when the summary is not enough.
  payload       jsonb
);

create index if not exists membership_events_user_id_idx
  on public.membership_events (user_id, created_at desc);

create index if not exists membership_events_created_at_idx
  on public.membership_events (created_at desc);

-- Only the service role (the webhook) writes; nobody reads from the client. The
-- table holds no secrets, but there is no reason to expose it publicly either.
alter table public.membership_events enable row level security;

revoke all on table public.membership_events from anon, authenticated;
grant all on table public.membership_events to service_role;

comment on table public.membership_events is
  'Audit trail of membership decisions made by the revenuecat-webhook edge function.';
comment on column public.membership_events.rows_updated is
  'Rows actually changed by the profiles UPDATE. 0 means the write went nowhere.';
comment on column public.membership_events.source is
  'payload = decided from the webhook event body; api = decided from a RevenueCat API lookup; skipped = no write attempted.';
