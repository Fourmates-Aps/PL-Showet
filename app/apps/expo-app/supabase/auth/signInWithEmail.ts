import { supabase } from "../client";
import { AuthPayload } from "./types";

export async function signInWithEmail({ email, password }: AuthPayload) {
  return await supabase.auth.signInWithPassword({
    email,
    password,
  });
}
