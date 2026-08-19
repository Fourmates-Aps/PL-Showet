import { supabase } from "@/supabase/client"; // eslint-disable-line no-restricted-imports

/**
 * Start an email change.
 *
 * This does NOT change the address immediately. Supabase runs with
 * `double_confirm_changes = true`, so it emails a confirmation link to BOTH the
 * current and the new address, and the change only lands once both are clicked.
 * The caller must say so — otherwise people update the field, see a success
 * toast, and assume they are done.
 *
 * `profiles.email` is kept in sync by the `on_auth_user_email_updated` trigger
 * (20260814150000_backfill_profiles_email.sql), so nothing needs writing here.
 */
export const updateEmail = async (email: string) => {
  const { data, error } = await supabase.auth.updateUser({ email: email.trim() });

  if (error?.code === "email_exists" || error?.code === "email_address_not_authorized") {
    throw new Error("Denne email er allerede i brug");
  }

  if (error?.code === "same_email") {
    throw new Error("Den nye email skal være forskellig fra den nuværende");
  }

  if (error?.code === "over_email_send_rate_limit") {
    throw new Error("Der er sendt for mange mails. Prøv igen om lidt.");
  }

  if (error) {
    throw new Error("Kunne ikke skifte email. Prøv igen.");
  }

  return data;
};
