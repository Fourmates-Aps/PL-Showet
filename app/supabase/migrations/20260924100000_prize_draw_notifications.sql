-- Push notifications for prize draws: a heads-up 24h before, and the result.
--
-- Two new preference columns on `notifications`. That table IS the type source —
-- `NotificationType = keyof Omit<Tables<"notifications">, "user_id">` in
-- `_utils/sendNotifications.ts` — so a notification type cannot exist without a
-- column here. Both default to true so the 12k existing rows are opted in
-- without a backfill; a user turns them off in Settings → Notifikationer.
alter table public.notifications
  add column if not exists prize_draw_soon boolean not null default true,
  add column if not exists prize_draw_result boolean not null default true;

comment on column public.notifications.prize_draw_soon is
  'Notify 24h before a scheduled prize draw.';
comment on column public.notifications.prize_draw_result is
  'Notify when a prize draw has been executed (winner gets a separate message).';

-- Idempotency markers. Both notifiers run on a schedule and would otherwise
-- re-send on every tick for as long as the prize matched their window. Stamping
-- the prize is what makes "send once per prize" true even if a run is retried.
alter table public.prizes
  add column if not exists draw_soon_notified_at timestamptz,
  add column if not exists result_notified_at timestamptz;

comment on column public.prizes.draw_soon_notified_at is
  'Set when the 24h heads-up was sent, so it is sent exactly once.';
comment on column public.prizes.result_notified_at is
  'Set when the result notification was sent, so it is sent exactly once.';

-- Recipients for both notifications.
--
-- Eligibility mirrors `execute_due_draws()` exactly — member by EITHER billing
-- source, staff excluded — because notifying someone who is not in the draw
-- would be a lie. Non-members are therefore never in this list.
--
-- `security definer` is required: `auth.users` is needed for the staff email
-- exclusion and is not readable by the caller.
create or replace function public.get_prize_draw_recipients(_result boolean)
returns table (user_id uuid, expo_push_tokens text[])
language sql
stable
security definer
set search_path = public
as $$
  select n.user_id, n.expo_push_tokens
  from public.notifications n
  join public.profiles p on p.id = n.user_id
  join auth.users u on u.id = p.id
  where case when _result then n.prize_draw_result else n.prize_draw_soon end
    and n.expo_push_tokens is not null
    and array_length(n.expo_push_tokens, 1) > 0
    and (p.is_member = true or p.is_legacy_member = true)
    and lower(u.email) not like '%@plshowet.dk%'
    and lower(u.email) not like '%@redmenfamily.dk%';
$$;

-- Only the service role sends notifications; no client should be able to read
-- the membership list or anyone's push tokens.
revoke all on function public.get_prize_draw_recipients(boolean) from public, anon, authenticated;
