import { Tables } from "../_types/database.types.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { handleError } from "./handleError.ts";

export const getActiveSeason = async (tournament: Tables<"fixtures_tournaments">) => {
  const currentTime = new Date().toISOString();

  try {
    const { data: activeSeason } = await supabaseAdmin
      .from("fixtures_seasons")
      .select()
      .eq("tournament_id", tournament.id)
      .eq("active", true)
      .gt("ends_at", currentTime)
      .limit(1)
      .single()
      .throwOnError();

    return activeSeason;
  } catch (error) {
    handleError("[getActiveSeason]: No active season", error);
  }
}

export type ActiveSeason = Awaited<ReturnType<typeof getActiveSeason>>;