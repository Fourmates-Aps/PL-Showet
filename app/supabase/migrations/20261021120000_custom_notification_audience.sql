-- Add a membership audience filter (all / paid / free) to custom notifications.
--
-- Admins can already target by club (fan_of) and notification-preference type.
-- This adds a third, independent dimension so a broadcast can be aimed at paying
-- users, free users, or everyone — combinable with the club and type filters.
--
-- "paid" = an active membership of either kind: RevenueCat (is_member) OR legacy
-- Frisbii/Reepay (is_legacy_member). "free" = neither. Nulls are treated as false.
--
-- The signature gains a parameter, so the old 2-arg function is dropped first and
-- recreated with 3 args — never left alongside the new one, which would reintroduce
-- the overload-ambiguity (PGRST203) we hit with get_user_ids_for_round_summary.

drop function if exists public.get_user_ids_for_custom_notification(text, text);

create or replace function public.get_user_ids_for_custom_notification(
  type text default null,
  club text default null,
  audience text default 'all'
)
 returns table(user_id uuid, expo_push_tokens text[])
 language sql
 stable
as $function$
  select distinct n.user_id, n.expo_push_tokens
  from notifications n
  join profiles p on p.id = n.user_id
  where n.expo_push_tokens is not null
    -- club: null = every club, otherwise fans of that club
    and (
      club is null
      or p.fan_of = club
    )
    -- type: null = ignore preference toggles (broadcast to everyone in the
    -- audience), otherwise only users who enabled that preference
    and (
      type is null
      or (type = 'new_episode' and n.new_episode = true)
      or (type = 'promotional' and n.promotional = true)
    )
    -- audience: membership filter
    and (
      audience is null
      or audience = 'all'
      or (audience = 'paid' and (coalesce(p.is_member, false) or coalesce(p.is_legacy_member, false)))
      or (audience = 'free' and not (coalesce(p.is_member, false) or coalesce(p.is_legacy_member, false)))
    );
$function$;
