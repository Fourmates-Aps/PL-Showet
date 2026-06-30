drop view if exists "public"."admin_stats_fixtures_rounds";

drop materialized view if exists "public"."fixtures_current_round_leaderboard";

drop materialized view if exists "public"."fixtures_lifetime_stats";

drop function if exists "public"."get_leagues_with_members"(_season_id uuid, _round_number integer);

alter table "public"."fixtures_seasons" add column "active" boolean not null default false;

alter table "public"."fixtures_seasons" add column "published" boolean not null default false;

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.draw_winner(_type public."DrawType")
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$DECLARE
  winner_id UUID;
  winner_email TEXT;
BEGIN
  /* Makes sure this only runs once a month */
  IF _type = 'Monthly'
     AND NOT (EXTRACT(DAY FROM CURRENT_DATE) BETWEEN 7 AND 13) THEN
    RETURN NULL;
  END IF;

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

create or replace view "public"."admin_stats_fixtures_rounds" as  SELECT fr.id AS round_id,
    fr.season_id,
    fr.number AS round_number,
    COALESCE(fs.unique_submissions, (0)::bigint) AS submissions
   FROM (public.fixtures_rounds fr
     LEFT JOIN ( SELECT fm.round_id,
            count(DISTINCT fs_1.user_id) AS unique_submissions
           FROM (public.fixtures_submissions fs_1
             JOIN public.fixtures_matches fm ON ((fs_1.match_id = fm.id)))
          GROUP BY fm.round_id) fs ON ((fr.id = fs.round_id)));


create materialized view "public"."fixtures_current_round_leaderboard" as  SELECT fs.user_id,
    sum(fs.points) AS total_points,
    rank() OVER (ORDER BY (sum(fs.points)) DESC) AS "position"
   FROM (public.fixtures_submissions fs
     JOIN public.fixtures_matches fm ON ((fs.match_id = fm.id)))
  WHERE ((fm.round_id = ( SELECT fr.id
           FROM public.fixtures_rounds fr
          WHERE (fr.starts_at < now())
          ORDER BY fr.number DESC
         LIMIT 1)) AND (fm.state > 1))
  GROUP BY fs.user_id;


create materialized view "public"."fixtures_lifetime_stats" as  SELECT fs.user_id,
    count(*) AS submissions,
    count(*) FILTER (WHERE (fs.points = ANY (ARRAY[9, 18]))) AS correct_results,
    count(*) FILTER (WHERE (fs.points >= 3)) AS correct_outcomes,
    sum(fs.points) AS points
   FROM (public.fixtures_submissions fs
     JOIN public.fixtures_matches fm ON ((fm.id = fs.match_id)))
  WHERE (fm.state = ANY (ARRAY[5, 7, 8]))
  GROUP BY fs.user_id;


CREATE OR REPLACE FUNCTION public.get_league_round(_league_id uuid, _season_id uuid, _round_number integer)
 RETURNS TABLE(id uuid, name text, created_at timestamp with time zone, defending_champion uuid, members jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
with member_stats as (
  select
    m.user_id,
    coalesce(s.points, 0) as points,
    rank() over (
      order by coalesce(s.points, 0) desc
    ) as rank
  from private.fixtures_leagues_members m
  left join public.fixtures_stats s
    on s.user_id = m.user_id
   and s.season_id = _season_id
   and s.round_number = _round_number
  where m.league_id = _league_id
)
select
  fl.id,
  fl.name,
  fl.created_at,
  fl.defending_champion_pl as defending_champion,
  coalesce(
    jsonb_agg(
      jsonb_build_object(
        'user_id', ms.user_id,
        'profile', to_jsonb(p),
        'points', ms.points,
        'rank', ms.rank
      )
    ) filter (where p.id is not null),
    '[]'::jsonb
  ) as members
from public.fixtures_leagues fl
join member_stats ms
  on true
left join public.profiles p
  on p.id = ms.user_id
where fl.id = _league_id
group by fl.id, fl.name, fl.created_at
$function$
;

CREATE OR REPLACE FUNCTION public.get_leagues_with_members(_season_id uuid, _round_number integer)
 RETURNS TABLE(id uuid, name text, host uuid, password text, created_at timestamp with time zone, defending_champion uuid, members jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
  select
    fl.id,
    fl.name,
    fl.host,
    case when fl.host = auth.uid() then fl.password end as password,
    fl.created_at,
    fl.defending_champion_pl as defending_champion,
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'user_id', r.user_id,
          'profile', to_jsonb(p),
          'points', r.points,
          'rank', r.rank
        )
      ) filter (where p.id is not null),
      '[]'::jsonb
    ) as members
  from public.fixtures_leagues fl
  join private.fixtures_leagues_members u
    on u.league_id = fl.id
  left join lateral (
    select
      m.user_id,
      coalesce(s.total_points, 0) as points,
      rank() over (
        partition by m.league_id
        order by coalesce(s.total_points, 0) desc
      ) as rank
    from private.fixtures_leagues_members m
    left join public.fixtures_stats s
      on s.user_id = m.user_id
     and s.season_id = _season_id
     and s.round_number = _round_number
    where m.league_id = fl.id
  ) r
    on true
  left join public.profiles p
    on p.id = r.user_id
  where u.user_id = auth.uid()
  group by fl.id, fl.name, fl.host, fl.password, fl.created_at
$function$
;

CREATE OR REPLACE FUNCTION public.get_user_ids_for_before_match_start()
 RETURNS TABLE(user_id uuid, expo_push_tokens text[])
 LANGUAGE sql
 STABLE
AS $function$SELECT DISTINCT
    p.id AS user_id,
    n.expo_push_tokens
  FROM profiles p
  JOIN notifications n
    ON n.user_id = p.id
  JOIN fixtures_matches fm
    ON fm.starts_at > now() + interval '14 minutes'
   AND fm.starts_at <= now() + interval '19 minutes'
  WHERE (p.is_member OR p.is_legacy_member)
    AND n.fixtures_before_match_start
    AND n.expo_push_tokens IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM fixtures_submissions fs
      WHERE fs.user_id = p.id
        AND fs.match_id = fm.id
    )$function$
;


