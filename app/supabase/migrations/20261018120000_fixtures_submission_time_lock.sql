-- Time-based submission lock.
--
-- Before: insert/update on fixtures_submissions was allowed whenever the match
-- row read `state = 1` (not started). That state is set by the external score
-- sync (the `update` edge function). When the sync stalled (Oct 2026 round 7:
-- statement-timeout rollback kept matches at state=1 for ~24h after kickoff),
-- the policy still said "editable" and ~183 users changed their picks after the
-- matches had been played — many copying the exact final score.
--
-- Fix: also require the scheduled kickoff to still be in the future
-- (`m.starts_at > now()`). The deadline no longer depends on the sync running;
-- a stuck state can't reopen the window. `state = 1` is kept so a match whose
-- state advances early (postponed/abandoned handling) still locks.
--
-- Both conditions must hold, so an edit is accepted only when the match is both
-- flagged not-started AND its kickoff time has not passed.

drop policy if exists "insert_valid_submission" on "public"."fixtures_submissions";
drop policy if exists "update_valid_submission" on "public"."fixtures_submissions";

create policy "insert_valid_submission"
  on "public"."fixtures_submissions"
  as permissive
  for insert
  to public
with check (
  (user_id = auth.uid())
  AND (EXISTS ( SELECT 1
    FROM public.fixtures_matches m
    WHERE m.id = fixtures_submissions.match_id
      AND m.state = 1
      AND m.starts_at > now()
  ))
);

create policy "update_valid_submission"
  on "public"."fixtures_submissions"
  as permissive
  for update
  to public
using ((user_id = auth.uid()))
with check (
  (user_id = auth.uid())
  AND (EXISTS ( SELECT 1
    FROM public.fixtures_matches m
    WHERE m.id = fixtures_submissions.match_id
      AND m.state = 1
      AND m.starts_at > now()
  ))
);
