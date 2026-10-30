-- ============================================================================
-- Quiz Gamification — Phase 5: auto-grade at deadline.
--
-- Until now an admin had to click "Bedøm" to grade a closed quiz. This adds a
-- pg_cron tick that grades every published quiz whose deadline has passed, so
-- results + points publish on their own within ~1 minute of the deadline. The
-- admin "Bedøm" button stays as a manual override (grade immediately, or if the
-- scheduler is paused).
--
-- Mirrors the prize-draw scheduler (execute_due_draws + cron): a cheap, indexed,
-- gated query (quizzes_due_idx), so a tick with nothing due is a no-op.
--
-- grade_quiz() already does the heavy lifting — FOR UPDATE lock, deadline
-- re-check, +2/correct scoring, stats rebuild, idempotency, logging. This just
-- finds the due quizzes and calls it, one at a time, isolating each in its own
-- sub-block so one bad quiz can't block the rest of the batch.
-- ============================================================================

create extension if not exists pg_cron;

create or replace function public.grade_due_quizzes()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  _q record;
  _graded integer := 0;
begin
  for _q in
    select id from public.quizzes
    where status = 'published' and graded_at is null and deadline <= now()
    order by deadline asc
  loop
    -- Each quiz in its own sub-transaction block: grade_quiz raising on one
    -- (e.g. a transient lock timeout) must not abort the others. The failure is
    -- recorded so the next tick retries it and an operator can see it.
    begin
      perform public.grade_quiz(_q.id);   -- _regrade defaults false
      _graded := _graded + 1;
    exception when others then
      insert into public.quiz_grade_log (quiz_id, kind, participants)
      values (_q.id, 'auto_error: ' || left(sqlerrm, 180), 0);
    end;
  end loop;
  return _graded;
end $$;

-- In-DB scheduled job → runs as the migration owner (postgres), which can
-- execute grade_quiz regardless of its service-role-only grant. No client path.
revoke all on function public.grade_due_quizzes() from public, anon, authenticated;

-- cron.schedule upserts by job name, so re-running this migration is safe.
-- Drop any prior copy first (unschedule raises when absent → swallow it).
do $$
begin
  perform cron.unschedule('grade-due-quizzes');
exception
  when others then null;
end $$;

-- Every minute: quizzes are time-sensitive and the query is a no-op when idle.
select cron.schedule('grade-due-quizzes', '* * * * *', $$ select public.grade_due_quizzes(); $$);
