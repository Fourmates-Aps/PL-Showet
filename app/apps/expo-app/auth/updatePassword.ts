import { supabase } from "@/supabase/client"; // eslint-disable-line no-restricted-imports
import { UserUpdatePassword } from "@/types/User";

export const updatePassword = async (credentials: UserUpdatePassword) => {
  const { data, error } = await supabase.auth.updateUser({
    password: credentials.password.value,
  });

  if (error?.code === "same_password") {
    throw new Error("Adgangskoden skal være forskellig fra den nuværende for at skifte");
  }

  if (error) {
    throw new Error("Kunne ikke opdatere adgangskode");
  }

  return data;
};
