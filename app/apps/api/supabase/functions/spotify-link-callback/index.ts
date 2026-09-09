// Spotify Open Access OAuth redirect URI (register this URL with Spotify).
//
// Spotify redirects the browser here after the user authorizes. We verify the
// signed `state`, exchange the code, register the user with Spotify (setting their
// initial entitlements from their current membership), record a bookkeeping row,
// and send the browser to Spotify's completion_url — then back into the app.
//
// verify_jwt = false: Spotify calls this with no Supabase JWT; trust comes from the
// signed `state` instead. Safe before allow-listing: without the Client Secret /
// Partner ID it can't complete, so it returns the browser to the app as "pending".
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { SPOTIFY, canCompleteLink, entitlementsForMember, exchangeCode, partnerUserId, registerUser, verifyState } from "../_shared/spotify.ts";

// Redirect the browser back into the app with a status the UI can message on.
const back = (status: string) => {
  const sep = SPOTIFY.appReturnUrl.includes("?") ? "&" : "?";
  return new Response(null, { status: 302, headers: { Location: `${SPOTIFY.appReturnUrl}${sep}spotify=${status}` } });
};

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const oauthError = url.searchParams.get("error");

    if (oauthError) return back("denied"); // user declined on Spotify's consent screen

    const userId = state ? await verifyState(state) : null;
    if (!userId || !code) return back("error");

    // Not fully configured yet (pre-allow-list): we validated the user, but can't
    // register them with Spotify without the Partner ID / Client Secret.
    if (!canCompleteLink()) return back("pending");

    const accessToken = await exchangeCode(code);
    if (!accessToken) return back("error");

    // Desired entitlements = current membership (RevenueCat OR legacy Frisbii).
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("is_member, is_legacy_member")
      .eq("id", userId)
      .maybeSingle();
    const isMember = !!(profile?.is_member || profile?.is_legacy_member);

    const puid = await partnerUserId(userId);
    const completionUrl = await registerUser(puid, entitlementsForMember(isMember), accessToken);
    if (!completionUrl) return back("error");

    // Bookkeeping only — Spotify is the source of truth for the link.
    // spotify_links is newer than the checked-in database.types.ts, so cast to reach it.
    // deno-lint-ignore no-explicit-any
    await (supabaseAdmin as any)
      .from("spotify_links")
      .upsert({ user_id: userId, partner_user_id: puid, linked_at: new Date().toISOString(), updated_at: new Date().toISOString() });

    // Send the user to Spotify to finish linking; Spotify returns them to the app.
    return new Response(null, { status: 302, headers: { Location: completionUrl } });
  } catch (e) {
    console.error("[spotify-link-callback]", e);
    return back("error");
  }
});
