-- Quizzes score +1 per correct answer, live, per question (quiz_submit_and_lock /
-- quiz_autolock_expired, since 20261127090000_quiz_timed_game.sql). That
-- migration meant to drop the old batch graders, which scored +2, but they are
-- still in production. Nothing calls them (no app/admin code, no cron); drop
-- them so a quiz can never be re-scored at +2 by accident. Idempotent.
drop function if exists public.grade_due_quizzes();
drop function if exists public.grade_quiz(uuid, boolean);
