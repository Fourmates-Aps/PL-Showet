import { supabase } from "../client";
import { AuthPayload } from "./types";

interface SignUpWithEmailProps extends AuthPayload {
  full_name: string;
  birth_year?: number;
}

export async function signUpWithEmail({ email, password, full_name, birth_year }: SignUpWithEmailProps) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // options: {
    //   emailRedirectTo: "https://example.com/welcome",
    // },
  });

  if (data && data.user?.id) {
    const update = await supabase
      .from("profiles")
      .update({ full_name, birth_year })
      .eq("id", data.user.id);

    if (update.error) {
      throw new Error("Kunne ikke oprette bruger");
    }
  }

  return { data, error };
}
