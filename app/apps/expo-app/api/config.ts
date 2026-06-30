import { supabase } from "@/supabase/client";
import { Database } from "auth/supabase/database.types";

export const getConfig = async () => {
  const environment: Database["public"]["Enums"]["Environment"] = __DEV__ ? "Development" : "Production";
  
  const { data } = await supabase
    .from("config")
    .select("*")
    .eq("environment", environment)
    .limit(1)
    .single()
    .throwOnError();

  return data;
};