import { isWeb } from "@/utils/isIOS";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { Database } from "auth/supabase/database.types";
import { AppState } from "react-native";

const supabaseProjectUrl = process.env.EXPO_PUBLIC_SUPABASE_PROJECT_URL;
const supabaseApiKey = process.env.EXPO_PUBLIC_SUPABASE_API_KEY;

if (!supabaseProjectUrl || !supabaseApiKey) throw Error("Env values for Supabase config missing");

export const supabase = createClient<Database>(supabaseProjectUrl, supabaseApiKey, {
  auth: {
    ...(isWeb ? {} : { storage: AsyncStorage }),
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

