-- ============================================================================
-- Quiz Gamification — Phase 3: admin mutations (validation lives in the DB).
-- All SECURITY DEFINER + service-role only. Admin API routes call these via the
-- service key after an isAdmin() check.
-- ============================================================================

-- Atomically create/replace a DRAFT quiz's content from a JSON payload.
-- _questions: [{ prompt, order_index, options: [{ label, order_index, is_correct }] }]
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
    insert into quiz_questions(quiz_id, prompt, order_index)
      values (_qz, _q->>'prompt', coalesce((_q->>'order_index')::int, 0))
      returning id into _qid;
    for _o in select * from jsonb_array_elements(coalesce(_q->'options', '[]'::jsonb)) loop
      insert into quiz_options(question_id, label, order_index, is_correct)
        values (_qid, _o->>'label', coalesce((_o->>'order_index')::int, 0),
                coalesce((_o->>'is_correct')::boolean, false));
    end loop;
  end loop;

  return _qz;
end $$;

-- Validate the full quiz, then publish (freezes content, opens submissions).
create or replace function public.publish_quiz(_quiz_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _status public.quiz_status; _deadline timestamptz; _bad int;
begin
  select status, deadline into _status, _deadline from quizzes where id = _quiz_id for update;
  if not found then raise exception 'quiz not found'; end if;
  if _status <> 'draft' then raise exception 'only draft quizzes can be published'; end if;
  if _deadline <= now() then raise exception 'deadline must be in the future'; end if;
  if not exists (select 1 from quiz_questions where quiz_id = _quiz_id) then
    raise exception 'quiz must have at least one question';
  end if;
  -- every question needs >= 2 options and exactly one correct answer
  select count(*) into _bad
  from quiz_questions q
  where q.quiz_id = _quiz_id
    and ( (select count(*) from quiz_options o where o.question_id = q.id) < 2
       or (select count(*) from quiz_options o where o.question_id = q.id and o.is_correct) <> 1 );
  if _bad > 0 then
    raise exception 'each question needs at least 2 options and exactly one correct answer';
  end if;
  update quizzes set status = 'published' where id = _quiz_id;
end $$;

-- End a published quiz immediately (deadline := now). Grading then proceeds.
create or replace function public.close_quiz_early(_quiz_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _status public.quiz_status;
begin
  select status into _status from quizzes where id = _quiz_id for update;
  if _status <> 'published' then raise exception 'only published quizzes can be closed early'; end if;
  update quizzes set deadline = now() where id = _quiz_id;
end $$;

-- Delete a quiz — only while draft (protects historical results).
create or replace function public.delete_quiz(_quiz_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _status public.quiz_status;
begin
  select status into _status from quizzes where id = _quiz_id for update;
  if _status <> 'draft' then raise exception 'only draft quizzes can be deleted'; end if;
  delete from quizzes where id = _quiz_id;
end $$;

-- Service-role only.
revoke execute on function public.save_quiz_draft(uuid, text, text, text, timestamptz, timestamptz, jsonb) from public, anon, authenticated;
revoke execute on function public.publish_quiz(uuid)     from public, anon, authenticated;
revoke execute on function public.close_quiz_early(uuid) from public, anon, authenticated;
revoke execute on function public.delete_quiz(uuid)      from public, anon, authenticated;
grant execute on function public.save_quiz_draft(uuid, text, text, text, timestamptz, timestamptz, jsonb) to service_role;
grant execute on function public.publish_quiz(uuid)     to service_role;
grant execute on function public.close_quiz_early(uuid) to service_role;
grant execute on function public.delete_quiz(uuid)      to service_role;
