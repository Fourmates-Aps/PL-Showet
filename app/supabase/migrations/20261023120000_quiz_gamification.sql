-- ============================================================================
-- Quiz Gamification — Phase 1: schema, constraints, RLS, and the authoritative
-- submit/grade routines. Separate quiz points + leaderboard; multiple-choice;
-- reveal-after-deadline; multi-question sets. +2 per correct answer.
--
-- Correctness notes (from review):
--  * Writes go through submit_answer() which row-locks the quiz (FOR SHARE) and
--    re-validates the deadline with clock_timestamp() AFTER the lock. Direct
--    client INSERT/UPDATE/DELETE on quiz_submissions is revoked. RLS is kept as
--    defense-in-depth, not the synchroniser.
--  * grade_quiz() row-locks the quiz (FOR UPDATE) — conflicts with submit's
--    FOR SHARE, giving a clean submission↔grading boundary. It delete-then-
--    rebuilds quiz_stats and RECOMPUTES overall totals (never increments), for
--    the union of old+new participants, so regrades can't double-count or leave
--    ghost scores.
--  * is_correct is never exposed to clients pre-reveal (quiz_options base is not
--    client-readable; clients use quiz_options_public / get_quiz_result).
-- ============================================================================

create extension if not exists pgcrypto;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'quiz_status') then
    create type public.quiz_status as enum ('draft', 'published', 'graded');
  end if;
end $$;

-- ── Tables ──────────────────────────────────────────────────────────────────
create table if not exists public.quizzes (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  image       text,
  status      public.quiz_status not null default 'draft',
  starts_at   timestamptz not null,
  deadline    timestamptz not null,
  graded_at   timestamptz,
  created_at  timestamptz not null default now(),
  constraint quizzes_schedule_chk check (starts_at < deadline)
);

create table if not exists public.quiz_questions (
  id          uuid primary key default gen_random_uuid(),
  quiz_id     uuid not null references public.quizzes(id) on delete cascade,
  prompt      text not null,
  order_index int not null default 0,
  -- Composite-unique target so submissions can FK (question_id, quiz_id).
  constraint quiz_questions_id_quiz_uk unique (id, quiz_id),
  constraint quiz_questions_order_uk unique (quiz_id, order_index)
);

create table if not exists public.quiz_options (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  label       text not null,
  order_index int not null default 0,
  is_correct  boolean not null default false,
  -- Composite-unique target so submissions can FK (option_id, question_id).
  constraint quiz_options_id_question_uk unique (id, question_id),
  constraint quiz_options_order_uk unique (question_id, order_index)
);

-- At most one correct option per question (exactly-one is validated at publish).
create unique index if not exists quiz_options_one_correct
  on public.quiz_options (question_id) where is_correct;

create table if not exists public.quiz_submissions (
  id          uuid primary key default gen_random_uuid(),
  quiz_id     uuid not null references public.quizzes(id) on delete cascade,
  question_id uuid not null,
  user_id     uuid not null references auth.users(id) on delete cascade,
  option_id   uuid not null,
  points      smallint not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint quiz_submissions_user_question_uk unique (user_id, question_id),
  -- question belongs to the quiz, and option belongs to the question.
  constraint quiz_submissions_question_fk foreign key (question_id, quiz_id)
    references public.quiz_questions (id, quiz_id) on delete cascade,
  constraint quiz_submissions_option_fk foreign key (option_id, question_id)
    references public.quiz_options (id, question_id) on delete cascade
);

create table if not exists public.quiz_stats (
  quiz_id         uuid not null references public.quizzes(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  points          int not null default 0,
  correct_count   int not null default 0,
  total_questions int not null default 0,
  constraint quiz_stats_pk primary key (quiz_id, user_id)
);

create table if not exists public.quiz_overall_stats (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  total_points   int not null default 0,
  quizzes_played int not null default 0,
  correct_total  int not null default 0
);

create table if not exists public.quiz_grade_log (
  id           uuid primary key default gen_random_uuid(),
  quiz_id      uuid not null references public.quizzes(id) on delete cascade,
  kind         text not null,
  graded_by    uuid,
  participants int not null default 0,
  created_at   timestamptz not null default now()
);

-- ── Indexes ─────────────────────────────────────────────────────────────────
create index if not exists quiz_submissions_quiz_user_idx on public.quiz_submissions (quiz_id, user_id);
create index if not exists quiz_stats_leaderboard_idx on public.quiz_stats (quiz_id, points desc, user_id);
create index if not exists quiz_overall_leaderboard_idx on public.quiz_overall_stats (total_points desc, user_id);
create index if not exists quizzes_due_idx on public.quizzes (deadline) where status = 'published' and graded_at is null;

-- ── Lifecycle + content-immutability + points guard ─────────────────────────
create or replace function public.quiz_enforce_transition()
returns trigger language plpgsql as $$
begin
  -- A graded quiz stays graded; published cannot revert to draft. Legal paths:
  -- draft→published, published→graded, graded→graded.
  if old.status = 'graded' and new.status <> 'graded' then
    raise exception 'cannot change status of a graded quiz';
  end if;
  if old.status = 'published' and new.status = 'draft' then
    raise exception 'cannot unpublish a quiz';
  end if;
  return new;
end $$;

drop trigger if exists quiz_enforce_transition_trg on public.quizzes;
create trigger quiz_enforce_transition_trg before update on public.quizzes
  for each row execute function public.quiz_enforce_transition();

-- Freeze questions/options once the quiz leaves draft (protects answered users).
create or replace function public.quiz_content_immutable()
returns trigger language plpgsql as $$
declare _quiz uuid; _status public.quiz_status; _qid uuid;
begin
  -- Separate branches: a quiz_questions row has no `question_id` field and a
  -- quiz_options row has no `quiz_id` field, so each path may only reference the
  -- column that exists on its own row type.
  if tg_table_name = 'quiz_questions' then
    _quiz := coalesce(new.quiz_id, old.quiz_id);
  else
    _qid := coalesce(new.question_id, old.question_id);
    select quiz_id into _quiz from public.quiz_questions where id = _qid;
  end if;
  select status into _status from public.quizzes where id = _quiz;
  if _status is distinct from 'draft' then
    raise exception 'quiz content is frozen once published';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists quiz_questions_immutable_trg on public.quiz_questions;
create trigger quiz_questions_immutable_trg before insert or update or delete on public.quiz_questions
  for each row execute function public.quiz_content_immutable();
drop trigger if exists quiz_options_immutable_trg on public.quiz_options;
create trigger quiz_options_immutable_trg before insert or update or delete on public.quiz_options
  for each row execute function public.quiz_content_immutable();

-- Points can only be set by trusted roles (grading/submit run SECURITY DEFINER
-- as the table owner). Defense-in-depth against any direct write.
create or replace function public.quiz_ignore_points()
returns trigger language plpgsql as $$
begin
  if current_user not in ('postgres', 'service_role', 'supabase_admin') then
    new.points := case when tg_op = 'UPDATE' then old.points else 0 end;
  end if;
  return new;
end $$;

drop trigger if exists quiz_ignore_points_trg on public.quiz_submissions;
create trigger quiz_ignore_points_trg before insert or update on public.quiz_submissions
  for each row execute function public.quiz_ignore_points();

-- ── Authoritative write path ────────────────────────────────────────────────
create or replace function public.submit_answer(_question_id uuid, _option_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _quiz_id uuid;
  _status public.quiz_status;
  _deadline timestamptz;
  _opt_question uuid;
begin
  if _uid is null then raise exception 'not authenticated'; end if;

  select quiz_id into _quiz_id from public.quiz_questions where id = _question_id;
  if _quiz_id is null then raise exception 'question not found'; end if;

  select question_id into _opt_question from public.quiz_options where id = _option_id;
  if _opt_question is distinct from _question_id then
    raise exception 'option does not belong to question';
  end if;

  -- Parent-row lock, THEN re-read + validate with wall-clock time.
  perform 1 from public.quizzes where id = _quiz_id for share;
  select status, deadline into _status, _deadline from public.quizzes where id = _quiz_id;

  if _status <> 'published' then raise exception 'quiz not open'; end if;
  if clock_timestamp() >= _deadline then raise exception 'deadline passed'; end if;

  insert into public.quiz_submissions (quiz_id, question_id, user_id, option_id, points)
  values (_quiz_id, _question_id, _uid, _option_id, 0)
  on conflict (user_id, question_id)
  do update set option_id = excluded.option_id, points = 0, updated_at = now();
end $$;

-- ── Grading / regrading (one authoritative routine) ─────────────────────────
create or replace function public.grade_quiz(_quiz_id uuid, _regrade boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare
  _status public.quiz_status;
  _deadline timestamptz;
  _affected uuid[];
begin
  select status, deadline into _status, _deadline
  from public.quizzes where id = _quiz_id for update;   -- conflicts with submit's FOR SHARE
  if not found then raise exception 'quiz % not found', _quiz_id; end if;

  if _regrade then
    if _status <> 'graded' then raise exception 'regrade only valid on a graded quiz'; end if;
  else
    if _status = 'graded' then return; end if;           -- idempotent no-op
    if _status <> 'published' then raise exception 'grade requires a published quiz'; end if;
    if clock_timestamp() < _deadline then raise exception 'deadline not reached'; end if;
  end if;

  -- Old participants (before rebuild) so dropped users get their overall fixed.
  select coalesce(array_agg(distinct user_id), '{}') into _affected
  from public.quiz_stats where quiz_id = _quiz_id;

  -- Score each submission: +2 if the chosen option is correct, else 0.
  update public.quiz_submissions s
    set points = case when o.is_correct then 2 else 0 end
    from public.quiz_options o
    where s.quiz_id = _quiz_id and s.option_id = o.id;

  -- Rebuild per-quiz stats from scratch.
  delete from public.quiz_stats where quiz_id = _quiz_id;
  insert into public.quiz_stats (quiz_id, user_id, points, correct_count, total_questions)
  select _quiz_id, s.user_id,
         coalesce(sum(s.points), 0),
         count(*) filter (where s.points > 0),
         (select count(*) from public.quiz_questions where quiz_id = _quiz_id)
  from public.quiz_submissions s
  where s.quiz_id = _quiz_id
  group by s.user_id;

  -- Mark graded before recomputing overall (so this quiz counts as graded).
  update public.quizzes set status = 'graded', graded_at = now() where id = _quiz_id;

  -- affected = old ∪ new participants.
  select coalesce(array_agg(distinct user_id), '{}') into _affected
  from (
    select unnest(_affected) as user_id
    union
    select user_id from public.quiz_stats where quiz_id = _quiz_id
  ) u;

  -- RECOMPUTE overall from authoritative per-quiz stats (never increment).
  if array_length(_affected, 1) is not null then
    delete from public.quiz_overall_stats where user_id = any(_affected);
    insert into public.quiz_overall_stats (user_id, total_points, quizzes_played, correct_total)
    select st.user_id, sum(st.points), count(distinct st.quiz_id), sum(st.correct_count)
    from public.quiz_stats st
    join public.quizzes qz on qz.id = st.quiz_id
    where st.user_id = any(_affected) and qz.status = 'graded'
    group by st.user_id;
  end if;

  insert into public.quiz_grade_log (quiz_id, kind, graded_by, participants)
  values (_quiz_id, case when _regrade then 'regrade' else 'grade' end, auth.uid(),
          (select count(*) from public.quiz_stats where quiz_id = _quiz_id));
end $$;

-- ── Reveal (results only once graded) ───────────────────────────────────────
create or replace function public.get_quiz_result(_quiz_id uuid)
returns table (question_id uuid, prompt text, correct_option_id uuid, your_option_id uuid, your_points smallint)
language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _status public.quiz_status;
begin
  select status into _status from public.quizzes where id = _quiz_id;
  if _status is distinct from 'graded' then raise exception 'results not available yet'; end if;
  return query
  select q.id, q.prompt,
         (select o.id from public.quiz_options o where o.question_id = q.id and o.is_correct limit 1),
         s.option_id, s.points
  from public.quiz_questions q
  left join public.quiz_submissions s on s.question_id = q.id and s.user_id = _uid
  where q.quiz_id = _quiz_id
  order by q.order_index;
end $$;

-- ── Public options view (no is_correct) ─────────────────────────────────────
-- Owned by the migration runner → bypasses quiz_options RLS, exposes safe cols.
create or replace view public.quiz_options_public as
select o.id, o.question_id, o.label, o.order_index
from public.quiz_options o
join public.quiz_questions q on q.id = o.question_id
join public.quizzes z on z.id = q.quiz_id
where z.status in ('published', 'graded');

-- ── RLS ─────────────────────────────────────────────────────────────────────
alter table public.quizzes            enable row level security;
alter table public.quiz_questions     enable row level security;
alter table public.quiz_options       enable row level security;  -- no policy → no client access
alter table public.quiz_submissions   enable row level security;
alter table public.quiz_stats         enable row level security;
alter table public.quiz_overall_stats enable row level security;
alter table public.quiz_grade_log     enable row level security;  -- no policy → no client access

drop policy if exists quizzes_read on public.quizzes;
create policy quizzes_read on public.quizzes for select
  using (status in ('published', 'graded'));

drop policy if exists quiz_questions_read on public.quiz_questions;
create policy quiz_questions_read on public.quiz_questions for select
  using (exists (select 1 from public.quizzes z where z.id = quiz_id and z.status in ('published', 'graded')));

drop policy if exists quiz_submissions_read_own on public.quiz_submissions;
create policy quiz_submissions_read_own on public.quiz_submissions for select
  using (user_id = auth.uid());
-- No insert/update/delete policies: all writes go through submit_answer().

drop policy if exists quiz_stats_read on public.quiz_stats;
create policy quiz_stats_read on public.quiz_stats for select using (true);
drop policy if exists quiz_overall_read on public.quiz_overall_stats;
create policy quiz_overall_read on public.quiz_overall_stats for select using (true);

-- ── Grants ──────────────────────────────────────────────────────────────────
revoke insert, update, delete on public.quiz_submissions from anon, authenticated;
revoke all on public.quiz_options from anon, authenticated;
grant select on public.quiz_options_public to anon, authenticated;
grant select on public.quizzes, public.quiz_questions, public.quiz_stats, public.quiz_overall_stats to anon, authenticated;
grant select on public.quiz_submissions to authenticated;

grant execute on function public.submit_answer(uuid, uuid) to authenticated;
grant execute on function public.get_quiz_result(uuid) to authenticated;
-- grade_quiz is service-only (edge fn / admin via service key).
revoke execute on function public.grade_quiz(uuid, boolean) from public, anon, authenticated;
grant execute on function public.grade_quiz(uuid, boolean) to service_role;
