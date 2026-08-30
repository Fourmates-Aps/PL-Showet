-- PROD HOTFIX: winner never shows on /lykkehjul.
--
-- Two faults found on the live DB (2026-08-30):
--   1. public.draw_results_public VIEW is MISSING → the app's winner read 404s
--      (relation does not exist), so no winner and no Hall of Fame ever render.
--   2. The draw never executes: the Mystery Box prize was ~50 min past its
--      draw_time but still status='scheduled' (draw_results is empty). The app
--      then shows "scheduled + time passed" as the drawing animation forever
--      with no winner to reveal. The pg_cron job that runs execute_due_draws()
--      is not firing on the current schedule.
--
-- This file is idempotent (create-or-replace throughout) and safe to run in the
-- Supabase SQL editor. It recreates the view, (re)defines execute_due_draws()
-- with the admin/staff exclusions, and schedules the draw check every 5 minutes.

-- ── 1. The PII-free public view the app reads ───────────────────────────────
create or replace view public.draw_results_public as
  select dr.id, dr.prize_id, dr.winner_user_id, dr.winner_name, dr.executed_at,
         p.title as prize_title, p.image as prize_image
  from public.draw_results dr
  join public.prizes p on p.id = dr.prize_id;

grant select on public.draw_results_public to anon, authenticated;

-- ── 2. The draw executor (latest version, with staff/admin exclusions) ──────
-- gen_random_bytes() comes from pgcrypto, which on Supabase is installed in the
-- `extensions` schema — so the function's search_path MUST include it, else the
-- draw fails with "function gen_random_bytes(integer) does not exist". (This is
-- why no draw ever completed: the original function set search_path = public.)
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

revoke execute on function public.execute_due_draws() from public;
grant execute on function public.execute_due_draws() to service_role;

-- ── 3. Schedule the draw check every 5 minutes (honours each draw_time) ─────
create extension if not exists pg_cron;

do $$
begin
  perform cron.unschedule('execute-due-draws');
exception
  when others then null;
end $$;

select cron.schedule('execute-due-draws', '*/5 * * * *', $$ select public.execute_due_draws(); $$);
