import { Tables } from "../_types/database.types.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { incrementDateByHours } from "./incrementDateBySeconds.ts";

export const getLatestRound = async (season: Tables<"fixtures_seasons">) => {

  const { data: latestRound } = await supabaseAdmin
    .from("fixtures_rounds")
    .select("*, matches:fixtures_matches!fixtures_matches_season_round_fkey(id, starts_at, home, away, state)")
    .eq("season_id", season.id)
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle()
    .throwOnError();

  const shouldActivateRound = latestRound && !latestRound.active && incrementDateByHours(latestRound.starts_at, 1) <= new Date();

  if (shouldActivateRound) {
    await supabaseAdmin
      .from("fixtures_rounds")
      .update({ active: true })
      .eq("id", latestRound.id)
      .throwOnError();
  }

  return latestRound;
}

export type LatestRound = Awaited<ReturnType<typeof getLatestRound>>;