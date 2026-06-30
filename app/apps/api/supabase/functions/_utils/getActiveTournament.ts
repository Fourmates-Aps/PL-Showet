import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { handleError } from "./handleError.ts";

export const getActiveTournament = async () => {
  try {
    const { data: activeTournament } = await supabaseAdmin
      .from("fixtures_tournaments")
      .select()
      .eq("active", true)
      .limit(1)
      .single()
      .throwOnError();

    return activeTournament;
  } catch (error) {
    handleError("[getActiveTournament]: No active tournament", error);
  }
}

export type ActiveTournament = Awaited<ReturnType<typeof getActiveTournament>>;