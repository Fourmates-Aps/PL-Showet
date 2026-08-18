import { createClient } from '@supabase/supabase-js';

// Service-role Supabase client for admin API routes (server-only). Bypasses RLS and can
// write the locked profiles.is_member column. Never import this into client components —
// it carries the secret key.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SECRET_KEY)');
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
