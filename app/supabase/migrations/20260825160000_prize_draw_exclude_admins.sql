-- Keep platform admins out of the prize draw — it's for paying members only.
--
-- The eligibility filter already excludes @plshowet.dk / @redmenfamily.dk /
-- @mortenkaltoft.com and steffenlbrandt@gmail.com. Add two more admin gmails.
-- (Clark@redmenfamily.dk is already covered by the @redmenfamily.dk domain rule.)
-- Also lower-case the whole filter so a mixed-case address can't slip through.
--
-- Both execute_due_draws() and active_member_count() are recreated verbatim from
-- 20260811160000_prize_draws.sql with only that shared filter changed, so the
-- draw's counting, winner pick and audit logging are otherwise untouched.

create or replace function public.execute_due_draws()
returns integer
language plpgsql
security definer
set search_path = public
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

    -- Atomic claim (replaces the Redis lock): only one worker flips scheduled → drawing.
    update public.prizes set status = 'drawing'
    where id = v_prize.id and status = 'scheduled';
    if not found then continue; end if;

    -- Eligible participants = all active members, excluding staff/admins.
    select count(*) into v_count
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.is_member = true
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

    -- Cryptographically secure, verifiable index: seed → first 8 hex → 32-bit int mod N.
    v_seed := encode(gen_random_bytes(16), 'hex');
    v_idx := (('x' || substr(v_seed, 1, 8))::bit(32)::bigint) % v_count;

    select p.id, p.public_name, u.email
    into v_winner, v_winner_name, v_winner_email
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.is_member = true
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
  where p.is_member = true
    and lower(u.email) not like '%@plshowet.dk%'
    and lower(u.email) not like '%@redmenfamily.dk%'
    and lower(u.email) not like '%@mortenkaltoft.com%'
    and lower(u.email) not in ('steffenlbrandt@gmail.com', 'danielsichlau@gmail.com', 'jonatanryinglarsen@gmail.com');
$$;

grant execute on function public.active_member_count() to authenticated, anon;
