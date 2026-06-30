import { signInWithEmail as supabaseSignInWithEmail } from "@/supabase/auth/signInWithEmail"; // eslint-disable-line no-restricted-imports
import { UserSignInWithEmail } from "@/types/User";

export const signInWithEmail = async (credentials: UserSignInWithEmail) => {
  const { data } = await supabaseSignInWithEmail({
    email: credentials.email.value,
    password: credentials.password.value,
  });

  return data;
};
