import { signUpWithEmail as supabaseSignUpWithEmail } from "@/supabase/auth/signUpWithEmail"; // eslint-disable-line no-restricted-imports
import { track } from "@/tracking";
import { UserSignUpWithEmail } from "@/types/User";

export const signUpWithEmail = async (credentials: UserSignUpWithEmail) => {
  const { data, error } = await supabaseSignUpWithEmail({
    email: credentials.email.value,
    password: credentials.password.value,
    full_name: credentials.name.value,
    birth_year: credentials.birth_year.value ? Number(credentials.birth_year.value) : undefined,
  });

  if (error) {
    throw new Error("Kunne ikke registrere bruger");
  }

  if (!data.user) {
    throw new Error("Fejl ved oprettelse af bruger");
  }

  track("AUTH_SIGNUP_ATTEMPT", {
    success: true,
    method: "email",
    user_id: data?.user?.id,
  });

  return data;
};
