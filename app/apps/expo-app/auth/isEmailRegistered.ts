import { isEmailRegistered as supabaseIsEmailRegistered } from "@/supabase/auth/isEmailRegistered"; // eslint-disable-line no-restricted-imports
import { UserIsEmailRegistered } from "@/types/User";

export const isEmailRegistered = ({ email }: UserIsEmailRegistered) => {
  return supabaseIsEmailRegistered({ email: email.value.toLowerCase() });
}
