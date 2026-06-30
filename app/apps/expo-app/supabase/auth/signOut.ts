import { supabase } from "../client";

export async function signOut() {
  const response = await supabase.auth.signOut();

  if (response.error) {
    throw new Error(`[signOut]: ${response.error.code} ${response.error.name} ${response.error.message}`);
  }

  return response;
}
