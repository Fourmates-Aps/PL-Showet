create extension if not exists "hypopg" with schema "extensions";

create extension if not exists "index_advisor" with schema "extensions";

-- Ensure proper ownership of draws table
ALTER TABLE "public"."draws" OWNER TO postgres;

alter table "public"."draws" add column "email" text not null default ''::text;

alter table "public"."draws" alter column "type" set default 'Weekly'::public."DrawType";

alter table "public"."draws" alter column "type" set data type public."DrawType" using "type"::text::public."DrawType";

CREATE INDEX fixtures_stats_user_id_idx ON public.fixtures_stats USING btree (user_id);

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.draw_winner(_type public."DrawType")
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$DECLARE
  winner_id UUID;
  winner_email TEXT;
BEGIN
  SELECT p.id, u.email
  INTO winner_id, winner_email
  FROM public.profiles p
  INNER JOIN auth.users u ON u.id = p.id
  WHERE 
    (p.is_member = true OR p.is_legacy_member = true)
    AND u.email NOT LIKE '%@plshowet.dk%'
    AND u.email NOT LIKE '%@redmenfamily.dk%'
    AND u.email NOT LIKE '%@mortenkaltoft.com%'
    AND u.email <> 'steffenlbrandt@gmail.com'
    AND u.email <> 'jonatanryinglarsen@gmail.com'
    AND NOT EXISTS (
      SELECT 1
      FROM public.draws d
      WHERE d.user_id = p.id AND d.type = _type
    )
  ORDER BY RANDOM()
  LIMIT 1;

  IF winner_id IS NOT NULL THEN
    INSERT INTO public.draws (user_id, type, email)
    VALUES (winner_id, _type, winner_email);
  END IF;

  RETURN winner_id;
END;$function$
;

CREATE OR REPLACE FUNCTION public.update_submission_points()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$BEGIN
  IF NEW.state IN (1, 10, 11, 12, 13, 14, 16) THEN
    UPDATE fixtures_submissions AS s
    SET points = 0
    WHERE s.match_id = NEW.id;
    RETURN NEW;
  END IF;

  IF (NEW.home_score IS DISTINCT FROM OLD.home_score)
     OR (NEW.away_score IS DISTINCT FROM OLD.away_score)
     OR (NEW.state = 2 AND OLD.state = 1) THEN

    UPDATE fixtures_submissions AS s
    SET points = (
      CASE
        WHEN s.home_score = NEW.home_score AND s.away_score = NEW.away_score THEN 9
        WHEN (s.home_score - s.away_score) = (NEW.home_score - NEW.away_score) THEN 4
        WHEN ((s.home_score > s.away_score AND NEW.home_score > NEW.away_score)
              OR (s.home_score < s.away_score AND NEW.home_score < NEW.away_score)
              OR (s.home_score = s.away_score AND NEW.home_score = NEW.away_score)) THEN 3
        ELSE 0
      END
    ) * CASE WHEN NEW.motw THEN 2 ELSE 1 END
    WHERE s.match_id = NEW.id;

  END IF;

  RETURN NEW;
END;$function$
;


  create policy "Members can view other submissions when match open"
  on "public"."fixtures_submissions"
  as permissive
  for select
  to authenticated
using (((user_id = ( SELECT auth.uid() AS uid)) OR ((EXISTS ( SELECT 1
   FROM public.fixtures_matches fm
  WHERE ((fm.id = fixtures_submissions.match_id) AND (fm.state <> ALL (ARRAY[(1)::smallint, (10)::smallint, (11)::smallint, (12)::smallint, (13)::smallint, (14)::smallint, (16)::smallint]))))) AND (EXISTS ( SELECT 1
   FROM public.profiles p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND ((p.is_member = true) OR (p.is_legacy_member = true))))))));



