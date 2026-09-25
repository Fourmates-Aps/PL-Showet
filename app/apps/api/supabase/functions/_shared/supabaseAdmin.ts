import { createClient } from "jsr:@supabase/supabase-js@2.57.4";
import type { Database } from "../_types/database.types.ts";

/**
 * Service-role Supabase client for edge functions.
 *
 * The URL and key come from the environment, which Supabase injects into every
 * function automatically — they are never written into the source. The service
 * role key bypasses row level security completely: anything holding it can read
 * and write every table, including other members' rows, so it must not live
 * anywhere it can be copied (this file previously hard-coded it, which also put
 * it in git history).
 *
 * Failing loudly here beats constructing a client with an empty key, which would
 * surface later as a confusing permission error on the first query.
 */
const url = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!url || !serviceRoleKey) {
  throw new Error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in the function environment");
}

export const supabaseAdmin = createClient<Database>(url, serviceRoleKey);
