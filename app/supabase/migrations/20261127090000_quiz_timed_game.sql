-- ============================================================================
-- Quiz Timed Game — per-question server-authoritative timers, immediate +1
-- scoring, reveal-after-each. Replaces the whole-quiz deadline + batch grade.
--
-- Flow: client caches the pick in memory and makes TWO RPC calls per question:
--   quiz_start_question(q)        -> stamps started_at + per-question deadline
--   quiz_submit_and_lock(q, opt)  -> evaluates, scores (+1/0), reveals, rolls up
-- quiz_my_progress(quiz) drives resume + the revealed state of locked questions.
--
-- Server is the clock authority. A started question's deadline can't be paused
-- by leaving the app; quiz_start_question auto-locks any expired-but-unlocked
-- preceding question (catch-up), so resume never deadlocks. Scoring is live:
-- quiz_stats is recomputed per lock; quiz_overall_stats is rolled up only when
-- the quiz's LAST question locks (so quizzes_played counts each quiz once).
-- Spec: docs/superpowers/specs/2026-11-26-quiz-timed-game-design.md
-- ============================================================================

-- ── Schema ──────────────────────────────────────────────────────────────────
alter table public.quiz_questions
  add column if not exists time_limit_seconds int not null default 30;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'quiz_questions_time_chk') then
    alter table public.quiz_questions
      add constraint quiz_questions_time_chk check (time_limit_seconds between 10 and 120);
  end if;
end $$;

alter table public.quiz_submissions
  add column if not exists started_at timestamptz,
  add column if not exists deadline   timestamptz,
  add column if not exists locked_at   timestamptz,
  add column if not exists is_correct  boolean;

-- A row is now created when a question STARTS; option is null until picked and
-- stays null on a no-answer timeout. The composite FK (option_id, question_id)
-- is MATCH SIMPLE (the default) → a null option_id bypasses the check cleanly.
alter table public.quiz_submissions alter column option_id drop not null;

-- Back-compat: existing rows from the old answer-anytime flow register as locked
-- (never re-playable) with correctness inferred from their awarded points.
update public.quiz_submissions
  set started_at = coalesce(started_at, created_at),
      deadline   = coalesce(deadline, created_at),
      locked_at  = coalesce(locked_at, created_at),
      is_correct = coalesce(is_correct, points > 0)
  where locked_at is null;

-- ── Storage bucket for quiz images ──────────────────────────────────────────
insert into storage.buckets (id, name, public)
  values ('quiz-images', 'quiz-images', true)
  on conflict (id) do nothing;

drop policy if exists quiz_images_public_read on storage.objects;
create policy quiz_images_public_read on storage.objects
  for select using (bucket_id = 'quiz-images');

-- ── Retire the batch auto-grade cron (scoring is live now) ──────────────────
do $$ begin
  perform cron.unschedule('grade-due-quizzes');
exception when others then null;
end $$;

-- ── One-time overall backfill under the new "completed quiz" rule ───────────
-- quizzes_played now means "every question locked", not "answered at least one".
-- Recompute EVERY overall row at deploy so the leaderboard is uniform instead of
-- drifting (old rows otherwise keep the old count until each user next finishes a
-- quiz). total_points/correct_total stay as points actually earned.
delete from public.quiz_overall_stats;
insert into public.quiz_overall_stats (user_id, total_points, quizzes_played, correct_total)
select pq.user_id,
       coalesce(sum(pq.points), 0),
       count(*) filter (where pq.locked_q >= pq.total_q and pq.total_q > 0),
       coalesce(sum(pq.correct_count), 0)
from (
  select st.user_id, st.quiz_id, st.points, st.correct_count,
         (select count(*) from public.quiz_questions q where q.quiz_id = st.quiz_id) as total_q,
         (select count(*) from public.quiz_submissions s
            where s.quiz_id = st.quiz_id and s.user_id = st.user_id and s.locked_at is not null) as locked_q
  from public.quiz_stats st
) pq
group by pq.user_id;

-- ── Stats roll-up helper ─────────────────────────────────────────────────────
-- Recompute (never increment) this user's per-quiz stats from their submissions.
-- When _include_overall, also recompute their overall row; quizzes_played counts
-- only quizzes where EVERY question is locked (so an abandoned quiz isn't "played").
create or replace function public.quiz_rollup_user_stats(_quiz_id uuid, _uid uuid, _include_overall boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.quiz_stats (quiz_id, user_id, points, correct_count, total_questions)
  select _quiz_id, _uid,
         coalesce(sum(s.points), 0),
         count(*) filter (where s.is_correct),
         (select count(*) from public.quiz_questions where quiz_id = _quiz_id)
  from public.quiz_submissions s
  where s.quiz_id = _quiz_id and s.user_id = _uid
  on conflict (quiz_id, user_id) do update
    set points = excluded.points,
        correct_count = excluded.correct_count,
        total_questions = excluded.total_questions;

  if _include_overall then
    delete from public.quiz_overall_stats where user_id = _uid;
    insert into public.quiz_overall_stats (user_id, total_points, quizzes_played, correct_total)
    select _uid,
           coalesce(sum(pq.points), 0),
           count(*) filter (where pq.locked_q >= pq.total_q and pq.total_q > 0),
           coalesce(sum(pq.correct_count), 0)
    from (
      select st.quiz_id, st.points, st.correct_count,
             (select count(*) from public.quiz_questions q where q.quiz_id = st.quiz_id) as total_q,
             (select count(*) from public.quiz_submissions s
                where s.quiz_id = st.quiz_id and s.user_id = _uid and s.locked_at is not null) as locked_q
      from public.quiz_stats st
      where st.user_id = _uid
    ) pq;
  end if;
end $$;

-- ── Internal: lock an expired, never-submitted question at its deadline ──────
create or replace function public.quiz_autolock_expired(_question_id uuid, _uid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _row public.quiz_submissions; _correct boolean; _is_last boolean;
begin
  select * into _row from public.quiz_submissions
    where user_id = _uid and question_id = _question_id for update;
  if not found or _row.locked_at is not null then return; end if;

  _correct := coalesce((select o.is_correct from public.quiz_options o where o.id = _row.option_id), false);
  update public.quiz_submissions
    set locked_at = deadline, is_correct = _correct, points = case when _correct then 1 else 0 end
    where id = _row.id;

  _is_last := not exists (
    select 1 from public.quiz_questions
    where quiz_id = _row.quiz_id
      and order_index > (select order_index from public.quiz_questions where id = _question_id)
  );
  perform public.quiz_rollup_user_stats(_row.quiz_id, _uid, _is_last);
end $$;

-- ── RPC: start a question (stamps server start + deadline) ──────────────────
create or replace function public.quiz_start_question(_question_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _quiz_id uuid; _order int; _tl int;
  _status public.quiz_status; _starts timestamptz; _qdeadline timestamptz;
  _prev record; _prev_qid uuid; _row public.quiz_submissions;
  _new_deadline timestamptz;
begin
  if _uid is null then raise exception 'not authenticated'; end if;

  select q.quiz_id, q.order_index, q.time_limit_seconds
    into _quiz_id, _order, _tl
    from public.quiz_questions q where q.id = _question_id;
  if _quiz_id is null then raise exception 'question not found'; end if;

  perform 1 from public.quizzes where id = _quiz_id for share;
  select status, starts_at, deadline into _status, _starts, _qdeadline
    from public.quizzes where id = _quiz_id;
  if _status <> 'published' then raise exception 'quiz not open'; end if;
  if clock_timestamp() < _starts or clock_timestamp() >= _qdeadline then
    raise exception 'quiz window closed';
  end if;

  -- Catch-up: scan ALL preceding questions. Auto-lock any that are started,
  -- unlocked, and past deadline+2s; a preceding question still live (not expired)
  -- means the client jumped ahead → reject.
  for _prev in
    select s.question_id, s.deadline as qdl
    from public.quiz_submissions s
    join public.quiz_questions qq on qq.id = s.question_id
    where s.user_id = _uid and s.quiz_id = _quiz_id
      and qq.order_index < _order and s.locked_at is null
  loop
    if clock_timestamp() > _prev.qdl + interval '2 seconds' then
      perform public.quiz_autolock_expired(_prev.question_id, _uid);
    else
      raise exception 'previous question still open';
    end if;
  end loop;

  -- Sequential guard: the immediate predecessor (greatest order_index < target)
  -- must be locked; a predecessor with no row means the client skipped ahead.
  select id into _prev_qid from public.quiz_questions
    where quiz_id = _quiz_id and order_index < _order
    order by order_index desc limit 1;
  if _prev_qid is not null then
    if not exists (
      select 1 from public.quiz_submissions
      where user_id = _uid and question_id = _prev_qid and locked_at is not null
    ) then
      raise exception 'previous question not locked';
    end if;
  end if;

  -- This question's own row.
  select * into _row from public.quiz_submissions
    where user_id = _uid and question_id = _question_id;
  if found then
    if _row.locked_at is not null then raise exception 'question already locked'; end if;
    if clock_timestamp() > _row.deadline + interval '2 seconds' then
      perform public.quiz_autolock_expired(_question_id, _uid);
      return jsonb_build_object('deadline', _row.deadline, 'remaining_seconds', 0, 'expired', true);
    end if;
    return jsonb_build_object(
      'deadline', _row.deadline,
      'remaining_seconds', greatest(0, ceil(extract(epoch from (_row.deadline - clock_timestamp()))))::int,
      'expired', false);
  end if;

  -- Fresh start.
  _new_deadline := clock_timestamp() + make_interval(secs => _tl);
  insert into public.quiz_submissions (quiz_id, question_id, user_id, option_id, points, started_at, deadline)
    values (_quiz_id, _question_id, _uid, null, 0, clock_timestamp(), _new_deadline);
  return jsonb_build_object('deadline', _new_deadline, 'remaining_seconds', _tl, 'expired', false);
end $$;

-- ── RPC: submit + lock (evaluate, score, reveal, roll up) ───────────────────
create or replace function public.quiz_submit_and_lock(_question_id uuid, _option_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _row public.quiz_submissions; _quiz_id uuid;
  _correct boolean; _correct_opt uuid; _is_last boolean; _pts int; _total int;
begin
  if _uid is null then raise exception 'not authenticated'; end if;

  -- Serialize the timeout-fire against a manual tap.
  select * into _row from public.quiz_submissions
    where user_id = _uid and question_id = _question_id for update;
  if not found then raise exception 'question not started'; end if;
  _quiz_id := _row.quiz_id;

  select id into _correct_opt from public.quiz_options
    where question_id = _question_id and is_correct limit 1;

  -- Already locked → idempotent: return the stored reveal, no re-roll-up.
  if _row.locked_at is not null then
    select coalesce(points, 0) into _total from public.quiz_stats
      where quiz_id = _quiz_id and user_id = _uid;
    return jsonb_build_object(
      'correct_option_id', _correct_opt, 'points_awarded', _row.points,
      'current_total_score', coalesce(_total, 0), 'is_correct', coalesce(_row.is_correct, false));
  end if;

  if clock_timestamp() <= _row.deadline + interval '2 seconds' then
    if _option_id is not null then
      perform 1 from public.quiz_options where id = _option_id and question_id = _question_id;
      if not found then raise exception 'option does not belong to question'; end if;
    end if;
    _correct := coalesce((select is_correct from public.quiz_options where id = _option_id), false);
    _pts := case when _correct then 1 else 0 end;
    update public.quiz_submissions
      set option_id = _option_id, is_correct = _correct, points = _pts, locked_at = clock_timestamp()
      where id = _row.id;
  else
    -- Past grace: lock at its deadline, ignore the late pick.
    _correct := coalesce((select is_correct from public.quiz_options where id = _row.option_id), false);
    _pts := case when _correct then 1 else 0 end;
    update public.quiz_submissions
      set is_correct = _correct, points = _pts, locked_at = _row.deadline
      where id = _row.id;
  end if;

  _is_last := not exists (
    select 1 from public.quiz_questions
    where quiz_id = _quiz_id
      and order_index > (select order_index from public.quiz_questions where id = _question_id)
  );
  perform public.quiz_rollup_user_stats(_quiz_id, _uid, _is_last);

  select coalesce(points, 0) into _total from public.quiz_stats
    where quiz_id = _quiz_id and user_id = _uid;
  return jsonb_build_object(
    'correct_option_id', _correct_opt, 'points_awarded', _pts,
    'current_total_score', coalesce(_total, 0), 'is_correct', _correct);
end $$;

-- ── RPC: my progress (resume + revealed state of locked questions) ──────────
create or replace function public.quiz_my_progress(_quiz_id uuid)
returns table (
  question_id       uuid,
  order_index       int,
  locked            boolean,
  your_option_id    uuid,
  is_correct        boolean,
  correct_option_id uuid,
  points            smallint,
  started_at        timestamptz,
  deadline          timestamptz
)
language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'not authenticated'; end if;
  return query
  select q.id, q.order_index,
         (s.locked_at is not null) as locked,
         s.option_id,
         s.is_correct,
         case when s.locked_at is not null
              then (select o.id from public.quiz_options o where o.question_id = q.id and o.is_correct limit 1)
              else null end,
         s.points, s.started_at, s.deadline
  from public.quiz_questions q
  left join public.quiz_submissions s on s.question_id = q.id and s.user_id = _uid
  where q.quiz_id = _quiz_id
  order by q.order_index;
end $$;

-- ── Retire the old write + batch-grade path; grant the new one ──────────────
drop function if exists public.submit_answer(uuid, uuid);
-- Batch grading is replaced by live per-question scoring. Drop the cron worker
-- first (it depends on grade_quiz), then grade_quiz itself, so no admin action
-- can re-score a quiz at the old +2.
drop function if exists public.grade_due_quizzes();
drop function if exists public.grade_quiz(uuid, boolean);

revoke all on function public.quiz_rollup_user_stats(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.quiz_autolock_expired(uuid, uuid) from public, anon, authenticated;
grant execute on function public.quiz_start_question(uuid) to authenticated;
grant execute on function public.quiz_submit_and_lock(uuid, uuid) to authenticated;
grant execute on function public.quiz_my_progress(uuid) to authenticated;

-- ── Admin save path: carry per-question time_limit_seconds ──────────────────
-- Same as 20261023130000's save_quiz_draft, with time_limit_seconds added to the
-- question insert (default 30 when the payload omits it).
create or replace function public.save_quiz_draft(
  _quiz_id     uuid,
  _title       text,
  _description text,
  _image       text,
  _starts_at   timestamptz,
  _deadline    timestamptz,
  _questions   jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare _qz uuid; _q jsonb; _qid uuid; _o jsonb;
begin
  if _quiz_id is null then
    insert into quizzes(title, description, image, starts_at, deadline)
      values (_title, _description, _image, _starts_at, _deadline)
      returning id into _qz;
  else
    perform 1 from quizzes where id = _quiz_id and status = 'draft';
    if not found then raise exception 'only draft quizzes can be edited'; end if;
    update quizzes set title = _title, description = _description, image = _image,
           starts_at = _starts_at, deadline = _deadline
     where id = _quiz_id;
    _qz := _quiz_id;
    delete from quiz_questions where quiz_id = _qz;   -- cascade clears options
  end if;

  for _q in select * from jsonb_array_elements(coalesce(_questions, '[]'::jsonb)) loop
    insert into quiz_questions(quiz_id, prompt, order_index, time_limit_seconds)
      values (_qz, _q->>'prompt', coalesce((_q->>'order_index')::int, 0),
              coalesce((_q->>'time_limit_seconds')::int, 30))
      returning id into _qid;
    for _o in select * from jsonb_array_elements(coalesce(_q->'options', '[]'::jsonb)) loop
      insert into quiz_options(question_id, label, order_index, is_correct)
        values (_qid, _o->>'label', coalesce((_o->>'order_index')::int, 0),
                coalesce((_o->>'is_correct')::boolean, false));
    end loop;
  end loop;

  return _qz;
end $$;

revoke execute on function public.save_quiz_draft(uuid, text, text, text, timestamptz, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.save_quiz_draft(uuid, text, text, text, timestamptz, timestamptz, jsonb) to service_role;
