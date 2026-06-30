-- Create SupportType enum
CREATE TYPE "SupportType" AS ENUM ('general', 'technical');

-- Create support table
CREATE TABLE IF NOT EXISTS public.support (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  type public."SupportType" NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.support OWNER TO postgres;

-- Enable Row Level Security
ALTER TABLE public.support ENABLE ROW LEVEL SECURITY;

