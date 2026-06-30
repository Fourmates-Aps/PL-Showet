import { supabase } from "../client";
import { AuthPayload } from "./types";

export async function isEmailRegistered({ email }: Pick<AuthPayload, "email">) {
  const { data, error } = await supabase.rpc("is_email_registered", { email });

  if (error) {
    console.error("[isEmailRegistered]", error);
    return false;
  }

  return data;
}
