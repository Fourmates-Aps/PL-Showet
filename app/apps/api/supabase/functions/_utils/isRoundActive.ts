import { Tables } from "../_types/database.types.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { Data } from "../_types/data.ts";
import { shouldUpdateMatchStates } from "./matchStates.ts";


export const isRoundActive = async ({ data: round }: Data<Tables<"fixtures_rounds"> | null>) => {
  if (!round) return false;

  const matches = await supabaseAdmin
    .from("fixtures_matches")
    .select("id")
    .in("state", shouldUpdateMatchStates)
    .eq("round_id", round.id)
    .limit(1)
    .maybeSingle()
    .throwOnError();

  return matches.count && matches.count > 0;
}