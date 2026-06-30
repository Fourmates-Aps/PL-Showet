import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";

export const getLatestRounds = async (limit: number = 1) => {
  const { data } = await supabaseAdmin
    .from("fixtures_rounds")
    .select("*")
    .is("published", true)
    .order("starts_at", { ascending: false })
    .limit(limit)
    .throwOnError();

  return data;
}