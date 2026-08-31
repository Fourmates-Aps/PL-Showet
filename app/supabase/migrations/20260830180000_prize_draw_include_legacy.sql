-- Include legacy (Frisbii) members in the prize draw.
--
-- Eligibility gated on `p.is_member = true` only, which is the RevenueCat flag —
-- so legacy Frisbii members (p.is_legacy_member) were left out of both the draw
-- and the participant count. Everywhere else in the app membership is
-- `is_member OR is_legacy_member` (utils/isMember.ts, the notification RPCs), so
-- match that here: a member by either billing source is entered.
--
-- Both execute_due_draws() and active_member_count() are recreated with only the
-- membership predicate widened; staff/admin exclusions, the pgcrypto search_path,
-- winner pick and audit logging are otherwise unchanged.

create extension if not exists pgcrypto with schema extensions;

create or replace function public.execute_due_draws()
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_prize record;
  v_count integer;
  v_processed integer := 0;
  v_seed text;
  v_idx bigint;
  v_winner uuid;
  v_winner_name text;
  v_winner_email text;
  v_started timestamptz;
begin
  for v_prize in
    select id from public.prizes
    where status = 'scheduled' and draw_time <= now()
    order by draw_time asc
  loop
    v_started := clock_timestamp();

    update public.prizes set status = 'drawing'
    where id = v_prize.id and status = 'scheduled';
    if not found then continue; end if;

    -- Eligible = members by EITHER billing source (RevenueCat or legacy Frisbii),
    -- minus staff/admins.
    select count(*) into v_count
    from public.profiles p
    join auth.users u on u.id = p.id
    where (p.is_member = true or p.is_legacy_member = true)
      and lower(u.email) not like '%@plshowet.dk%'
      and lower(u.email) not like '%@redmenfamily.dk%'
      and lower(u.email) not like '%@mortenkaltoft.com%'
      and lower(u.email) not in ('steffenlbrandt@gmail.com', 'danielsichlau@gmail.com', 'jonatanryinglarsen@gmail.com');

    if v_count = 0 then
      update public.prizes set status = 'cancelled' where id = v_prize.id;
      insert into public.draw_results (prize_id, audit_log)
      values (v_prize.id, jsonb_build_object('total_participants', 0, 'reason', 'no_participants'))
      on conflict (prize_id) do nothing;
      v_processed := v_processed + 1;
      continue;
    end if;

    v_seed := encode(gen_random_bytes(16), 'hex');
    v_idx := (('x' || substr(v_seed, 1, 8))::bit(32)::bigint) % v_count;

    select p.id, p.public_name, u.email
    into v_winner, v_winner_name, v_winner_email
    from public.profiles p
    join auth.users u on u.id = p.id
    where (p.is_member = true or p.is_legacy_member = true)
      and lower(u.email) not like '%@plshowet.dk%'
      and lower(u.email) not like '%@redmenfamily.dk%'
      and lower(u.email) not like '%@mortenkaltoft.com%'
      and lower(u.email) not in ('steffenlbrandt@gmail.com', 'danielsichlau@gmail.com', 'jonatanryinglarsen@gmail.com')
    order by p.id
    offset v_idx limit 1;

    insert into public.draw_results (prize_id, winner_user_id, winner_name, winner_email, random_seed, audit_log)
    values (
      v_prize.id, v_winner, v_winner_name, v_winner_email, v_seed,
      jsonb_build_object(
        'total_participants', v_count,
        'winner_index', v_idx,
        'duration_ms', round(extract(epoch from (clock_timestamp() - v_started)) * 1000),
        'executed_by', 'pg_cron:execute_due_draws'
      )
    )
    on conflict (prize_id) do nothing;

    update public.prizes set status = 'completed' where id = v_prize.id;
    v_processed := v_processed + 1;
  end loop;

  return v_processed;
end;
$$;

revoke execute on function public.execute_due_draws() from public;
grant execute on function public.execute_due_draws() to service_role;

create or replace function public.active_member_count()
returns integer
language sql
security definer
set search_path = public
stable
as $$
  select count(*)::int
  from public.profiles p
  join auth.users u on u.id = p.id
  where (p.is_member = true or p.is_legacy_member = true)
    and lower(u.email) not like '%@plshowet.dk%'
    and lower(u.email) not like '%@redmenfamily.dk%'
    and lower(u.email) not like '%@mortenkaltoft.com%'
    and lower(u.email) not in ('steffenlbrandt@gmail.com', 'danielsichlau@gmail.com', 'jonatanryinglarsen@gmail.com');
$$;

grant execute on function public.active_member_count() to authenticated, anon;
