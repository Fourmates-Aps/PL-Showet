import { supabase } from "../client";

/**
 * Signs the user out of THIS device.
 *
 * We use `scope: "local"` (clear the locally-stored session) instead of the
 * default `global` scope. Global scope POSTs to the server `/logout` endpoint,
 * which needs a valid access token and returns 403 / `AuthSessionMissingError`
 * when the token is expired or the session is out of sync — which threw here and
 * left the user stuck "logged in". Local sign-out never contacts the server, so
 * the Log out button always works. A missing session is treated as
 * already-signed-out rather than an error.
 */
export async function signOut() {
  const response = await supabase.auth.signOut({ scope: "local" });

  if (response.error && response.error.name !== "AuthSessionMissingError") {
    throw new Error(`[signOut]: ${response.error.code} ${response.error.name} ${response.error.message}`);
  }

  return response;
}
