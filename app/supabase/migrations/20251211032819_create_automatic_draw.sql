-- Create enum type for draw types
CREATE TYPE "DrawType" AS ENUM ('Weekly', 'Monthly');

-- Create draws table
CREATE TABLE IF NOT EXISTS public.draws (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type public."DrawType" NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Set table owner
ALTER TABLE public.draws OWNER TO postgres;

-- Enable Row Level Security
ALTER TABLE public.draws ENABLE ROW LEVEL SECURITY;

-- Create function to draw a random winner
CREATE OR REPLACE FUNCTION draw_winner(_type public."DrawType")
RETURNS UUID AS $$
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
$$ LANGUAGE plpgsql;
