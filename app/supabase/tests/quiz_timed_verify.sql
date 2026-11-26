-- Read-only verification for 20261127090000_quiz_timed_game.sql.
-- Safe on any DB (catalog checks only, no writes). Run AFTER applying the migration:
--   supabase db query --remote -f supabase/tests/quiz_timed_verify.sql
-- Raises on the first failed invariant; prints "quiz_timed_game: OK" when all pass.
do $$
begin
  -- Columns
  assert (select is_nullable from information_schema.columns
          where table_name='quiz_submissions' and column_name='option_id') = 'YES',
    'option_id should be nullable';
  assert exists (select 1 from information_schema.columns
          where table_name='quiz_submissions' and column_name in ('started_at','deadline','locked_at','is_correct')
          group by table_name having count(*) = 4),
    'quiz_submissions timer columns missing';
  assert exists (select 1 from information_schema.columns
          where table_name='quiz_questions' and column_name='time_limit_seconds'),
    'quiz_questions.time_limit_seconds missing';
  assert exists (select 1 from pg_constraint where conname='quiz_questions_time_chk'),
    'time-limit check constraint missing';

  -- Storage bucket
  assert exists (select 1 from storage.buckets where id='quiz-images' and public),
    'quiz-images bucket missing/!public';

  -- Functions present / retired
  assert exists (select 1 from pg_proc where proname='quiz_start_question'),  'quiz_start_question missing';
  assert exists (select 1 from pg_proc where proname='quiz_submit_and_lock'), 'quiz_submit_and_lock missing';
  assert exists (select 1 from pg_proc where proname='quiz_my_progress'),     'quiz_my_progress missing';
  assert exists (select 1 from pg_proc where proname='quiz_rollup_user_stats'),'quiz_rollup_user_stats missing';
  assert not exists (select 1 from pg_proc where proname='submit_answer'),    'submit_answer should be dropped';

  -- Cron retired
  assert not exists (select 1 from cron.job where jobname='grade-due-quizzes'),
    'auto-grade cron should be unscheduled';

  raise notice 'quiz_timed_game: OK';
end $$;
