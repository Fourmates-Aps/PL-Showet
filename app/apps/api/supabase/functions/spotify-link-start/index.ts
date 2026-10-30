// Starts Spotify Open Access account linking for the authenticated user.
//
// The browser can't redirect straight to Spotify with a Supabase JWT attached, so
// the app POSTs here (JWT in the Authorization header); we verify the session,
// mint a signed `state` bound to the user, and return the Spotify authorize URL.
// The app then navigates the browser to it. Safe to deploy before allow-listing:
// it only needs the Client ID + state secret (no Partner ID / Client Secret).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { authorizeUrl, canStartLink, signState } from "../_shared/spotify.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { ...CORS, "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "Method Not Allowed" }, 405);

  try {
    if (!canStartLink()) return json({ error: "Spotify linking is not configured yet.", reason: "not_configured" }, 503);

    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: userData, error } = await supabaseAdmin.auth.getUser(jwt);
    if (error || !userData.user) return json({ error: "Unauthorized" }, 401);

    const state = await signState(userData.user.id);
    return json({ authorizeUrl: authorizeUrl(state) });
  } catch (e) {
    console.error("[spotify-link-start]", e);
    return json({ error: "Internal error" }, 500);
  }
});
