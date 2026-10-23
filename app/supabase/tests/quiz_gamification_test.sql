-- ============================================================================
-- Quiz Gamification — Phase 2 correctness tests.
-- Run the WHOLE file in the Supabase SQL editor. It wraps everything in a
-- transaction and ROLLBACKs at the end, so it leaves no data behind (real
-- users' overall stats are restored by the rollback). Each check prints
-- "PASS: …" via NOTICE; the first failure raises and aborts.
--
-- Covers: scoring (+2/0), finalization, idempotent double-grade,
-- regrade-drops-ghost-score, deadline enforcement, regrade contract,
-- published-content freeze, one-correct constraint, option↔question FK.
--
-- Needs ≥3 existing auth.users (FKs require real user ids).
-- ============================================================================

BEGIN;

DO $$
DECLARE
  qz uuid; qz2 uuid; qz3 uuid;
  q1 uuid; q2 uuid; q3 uuid; q4 uuid;
  q1a uuid; q1b uuid; q2a uuid; q2b uuid; o3 uuid; o4 uuid;
  u1 uuid; u2 uuid; u3 uuid;
  v int; before_u1 int;
BEGIN
  SELECT id INTO u1 FROM auth.users ORDER BY created_at LIMIT 1;
  SELECT id INTO u2 FROM auth.users ORDER BY created_at OFFSET 1 LIMIT 1;
  SELECT id INTO u3 FROM auth.users ORDER BY created_at OFFSET 2 LIMIT 1;
  IF u3 IS NULL THEN RAISE EXCEPTION 'need >= 3 auth.users to run this test'; END IF;

  -- ── Build a quiz (draft) → publish with a past deadline so it's gradeable ──
  INSERT INTO quizzes(title, starts_at, deadline)
    VALUES ('TEST QUIZ', now() - interval '2h', now() - interval '1h') RETURNING id INTO qz;
  INSERT INTO quiz_questions(quiz_id, prompt, order_index) VALUES (qz, 'Q1', 0) RETURNING id INTO q1;
  INSERT INTO quiz_questions(quiz_id, prompt, order_index) VALUES (qz, 'Q2', 1) RETURNING id INTO q2;
  INSERT INTO quiz_options(question_id, label, order_index, is_correct) VALUES (q1,'A',0,true)  RETURNING id INTO q1a;
  INSERT INTO quiz_options(question_id, label, order_index, is_correct) VALUES (q1,'B',1,false) RETURNING id INTO q1b;
  INSERT INTO quiz_options(question_id, label, order_index, is_correct) VALUES (q2,'A',0,false) RETURNING id INTO q2a;
  INSERT INTO quiz_options(question_id, label, order_index, is_correct) VALUES (q2,'B',1,true)  RETURNING id INTO q2b;
  UPDATE quizzes SET status = 'published' WHERE id = qz;

  -- ── Published content is frozen ──
  BEGIN
    UPDATE quiz_options SET label = 'X' WHERE id = q1a;
    RAISE EXCEPTION 'FAIL: editing a published quiz option should be blocked';
  EXCEPTION WHEN others THEN
    IF SQLERRM LIKE '%frozen%' THEN RAISE NOTICE 'PASS: published content is frozen';
    ELSE RAISE; END IF;
  END;

  -- ── Seed answers (direct insert = service path; submit_answer needs a JWT) ──
  INSERT INTO quiz_submissions(quiz_id, question_id, user_id, option_id) VALUES
    (qz, q1, u1, q1a), (qz, q2, u1, q2b),   -- u1: both correct → 4
    (qz, q1, u2, q1a), (qz, q2, u2, q2a),   -- u2: one correct  → 2
    (qz, q1, u3, q1b);                       -- u3: one wrong, q2 unanswered → 0

  before_u1 := coalesce((SELECT total_points FROM quiz_overall_stats WHERE user_id = u1), 0);

  -- ── Grade ──
  PERFORM grade_quiz(qz);

  SELECT points INTO v FROM quiz_stats WHERE quiz_id = qz AND user_id = u1;
  IF v <> 4 THEN RAISE EXCEPTION 'FAIL: u1 = % expected 4', v; END IF;
  SELECT points INTO v FROM quiz_stats WHERE quiz_id = qz AND user_id = u2;
  IF v <> 2 THEN RAISE EXCEPTION 'FAIL: u2 = % expected 2', v; END IF;
  SELECT points INTO v FROM quiz_stats WHERE quiz_id = qz AND user_id = u3;
  IF v <> 0 THEN RAISE EXCEPTION 'FAIL: u3 = % expected 0', v; END IF;
  SELECT total_questions INTO v FROM quiz_stats WHERE quiz_id = qz AND user_id = u1;
  IF v <> 2 THEN RAISE EXCEPTION 'FAIL: total_questions = % expected 2', v; END IF;
  RAISE NOTICE 'PASS: scoring (+2 correct, 0 wrong/unanswered) & total_questions';

  PERFORM 1 FROM quizzes WHERE id = qz AND status = 'graded' AND graded_at IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'FAIL: quiz not finalized'; END IF;
  SELECT total_points INTO v FROM quiz_overall_stats WHERE user_id = u1;
  IF v <> before_u1 + 4 THEN RAISE EXCEPTION 'FAIL: overall u1 = % expected %', v, before_u1 + 4; END IF;
  RAISE NOTICE 'PASS: finalized + overall recomputed';

  -- ── Idempotent: double-grade must not double-count ──
  PERFORM grade_quiz(qz);
  SELECT total_points INTO v FROM quiz_overall_stats WHERE user_id = u1;
  IF v <> before_u1 + 4 THEN RAISE EXCEPTION 'FAIL: double-grade changed overall to % (expected %)', v, before_u1 + 4; END IF;
  RAISE NOTICE 'PASS: double-grade is a no-op (no double-count)';

  -- ── Regrade drops a ghost score from BOTH tables ──
  DELETE FROM quiz_submissions WHERE quiz_id = qz AND user_id = u1;  -- u1 loses all answers
  PERFORM grade_quiz(qz, true);                                      -- authorized regrade
  PERFORM 1 FROM quiz_stats WHERE quiz_id = qz AND user_id = u1;
  IF FOUND THEN RAISE EXCEPTION 'FAIL: ghost quiz_stats row survived regrade'; END IF;
  SELECT coalesce(total_points, 0) INTO v FROM quiz_overall_stats WHERE user_id = u1;
  IF v <> before_u1 THEN RAISE EXCEPTION 'FAIL: regrade overall u1 = % expected %', v, before_u1; END IF;
  RAISE NOTICE 'PASS: regrade removes ghost from quiz_stats + overall';

  -- ── Deadline + regrade-contract guards ──
  INSERT INTO quizzes(title, starts_at, deadline)
    VALUES ('TEST QUIZ 2', now() - interval '2h', now() + interval '1h') RETURNING id INTO qz2;  -- future deadline
  UPDATE quizzes SET status = 'published' WHERE id = qz2;

  BEGIN
    PERFORM grade_quiz(qz2);
    RAISE EXCEPTION 'FAIL: grading before the deadline should be rejected';
  EXCEPTION WHEN others THEN
    IF SQLERRM LIKE '%deadline not reached%' THEN RAISE NOTICE 'PASS: grade before deadline rejected';
    ELSE RAISE; END IF;
  END;

  BEGIN
    PERFORM grade_quiz(qz2, true);
    RAISE EXCEPTION 'FAIL: regrade on a non-graded quiz should be rejected';
  EXCEPTION WHEN others THEN
    IF SQLERRM LIKE '%regrade only valid%' THEN RAISE NOTICE 'PASS: regrade rejected on non-graded quiz';
    ELSE RAISE; END IF;
  END;

  -- ── Constraint tests on a fresh DRAFT quiz (not frozen) ──
  INSERT INTO quizzes(title, starts_at, deadline)
    VALUES ('TEST QUIZ 3', now(), now() + interval '1d') RETURNING id INTO qz3;
  INSERT INTO quiz_questions(quiz_id, prompt, order_index) VALUES (qz3, 'Q3', 0) RETURNING id INTO q3;
  INSERT INTO quiz_questions(quiz_id, prompt, order_index) VALUES (qz3, 'Q4', 1) RETURNING id INTO q4;
  INSERT INTO quiz_options(question_id, label, order_index, is_correct) VALUES (q3,'A',0,true)  RETURNING id INTO o3;
  INSERT INTO quiz_options(question_id, label, order_index, is_correct) VALUES (q4,'A',0,true)  RETURNING id INTO o4;

  BEGIN
    INSERT INTO quiz_options(question_id, label, order_index, is_correct) VALUES (q3,'B',1,true);
    RAISE EXCEPTION 'FAIL: a second correct option should be rejected';
  EXCEPTION WHEN unique_violation THEN RAISE NOTICE 'PASS: at most one correct option per question';
  END;

  BEGIN
    INSERT INTO quiz_submissions(quiz_id, question_id, user_id, option_id) VALUES (qz3, q3, u1, o4); -- o4 ∈ q4, not q3
    RAISE EXCEPTION 'FAIL: an option from another question was accepted';
  EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'PASS: option must belong to its question (composite FK)';
  END;

  RAISE NOTICE '──────────────────────────────';
  RAISE NOTICE 'ALL QUIZ TESTS PASSED';
END $$;

ROLLBACK;  -- nothing persists

-- ============================================================================
-- CONCURRENCY BOUNDARY (needs two live psql sessions — cannot interleave in the
-- SQL editor). Proves grader FOR UPDATE blocks a late submit_answer, which then
-- sees 'graded' and is rejected. Replace :quiz/:question/:option/JWT as needed.
--
-- Session A (the grader):
--   BEGIN;
--   SELECT status FROM quizzes WHERE id = '<quiz>' FOR UPDATE;   -- holds the lock
--   -- leave open
--
-- Session B (a late submitter, authenticated as a user):
--   SELECT submit_answer('<question>', '<option>');   -- BLOCKS on A's lock
--
-- Session A:
--   SELECT grade_quiz('<quiz>');   -- sets status='graded'
--   COMMIT;
--
-- Session B then unblocks and must RAISE 'quiz not open' (status is now graded),
-- i.e. the late answer is NOT scored. Expected: ✅ rejected.
-- ============================================================================
