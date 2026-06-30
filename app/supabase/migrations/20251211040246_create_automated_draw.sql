set check_function_bodies = off;

-- Ensure DrawType enum exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DrawType') THEN
    CREATE TYPE "DrawType" AS ENUM ('Weekly', 'Monthly');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.draw_winner(_type public."DrawType")
 RETURNS uuid
 LANGUAGE plpgsql
AS $function$
DECLARE
  winner_id UUID;
BEGIN
  SELECT p.id INTO winner_id
  FROM public.profiles p
  INNER JOIN auth.users u ON u.id = p.id
  WHERE 
    (p.is_member = true OR p.is_legacy_member = true)
    AND u.email NOT LIKE '%@plshowet.dk%'
    AND u.email NOT LIKE '%@redmenfamily.dk%'
    AND u.email NOT LIKE '%@mortenkaltoft.com%'
    AND u.email <> 'steffenlbrandt@gmail.com'
    AND NOT EXISTS (
      SELECT 1
      FROM public.draws d 
      WHERE d.user_id = p.id AND d.type = _type
    )
  ORDER BY RANDOM()
  LIMIT 1;
  
  -- Insert the winner into draws table if a winner was found
  IF winner_id IS NOT NULL THEN
    INSERT INTO public.draws (user_id, type)
    VALUES (winner_id, _type);
  END IF;
  
  RETURN winner_id;
END;
$function$
;

grant delete on table "public"."draws" to "postgres";

grant insert on table "public"."draws" to "postgres";

grant references on table "public"."draws" to "postgres";

grant select on table "public"."draws" to "postgres";

grant trigger on table "public"."draws" to "postgres";

grant truncate on table "public"."draws" to "postgres";

grant update on table "public"."draws" to "postgres";


