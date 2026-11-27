// Mints a short-lived Mux playback JWT for signed (premium) content, but only for
// entitled members. The caller's Supabase JWT is verified at the gateway (verify_jwt)
// and again here to resolve the user; entitlement is read server-side from `profiles`.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";
import { loadSigningKey, signMuxJwt, STREAM_TTL_SECONDS } from "../_shared/muxJwt.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: CORS });

  try {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
    if (userErr || !userData.user) return res.error(new Error("Unauthorized"), 401);

    const { contentId, kind } = await req.json().catch(() => ({}));
    if (!contentId || (kind !== "audio" && kind !== "video")) {
      return res.error(new Error("Missing contentId or kind"), 400);
    }

    const { data: content } = await supabaseAdmin
      .from("content")
      .select("premium, video_premium, video_playback_id, signed_playback_id, video_signed_playback_id")
      .eq("id", contentId)
      .single()
      .throwOnError();

    const c = content as unknown as {
      premium: boolean;
      video_premium: boolean;
      video_playback_id: string | null;
      signed_playback_id: string | null;
      video_signed_playback_id: string | null;
    };

    // Mirrors `signedIdFor` in the app's `utils/getPlaybackUri.ts`. The video-specific
    // id is only right when the episode HAS a separate video asset; most premium
    // episodes are a single asset carrying both tracks, whose signed id is
    // `signed_playback_id`. Asking for `video_signed_playback_id` on those 404s here,
    // so no token is minted and playback quietly rides the public stream — which stops
    // working the moment that public id is revoked.
    const playbackId = kind === "video" && c.video_playback_id ? c.video_signed_playback_id : c.signed_playback_id;
    if (!playbackId) return res.error(new Error("No signed playback for this content"), 404);

    // Audio needs entitlement only when the whole episode is premium; video needs it
    // when the episode is premium OR its video track is paywalled (video_premium).
    const requiresEntitlement = kind === "video" ? c.premium || c.video_premium : c.premium;

    if (requiresEntitlement) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("is_member, is_legacy_member")
        .eq("id", userData.user.id)
        .single();

      const isMember = !!(profile?.is_member || profile?.is_legacy_member);
      if (!isMember) return res.error(new Error("Forbidden"), 403);
    }

    const { keyId, key } = await loadSigningKey();
    const { token, exp } = await signMuxJwt(playbackId, keyId, key, STREAM_TTL_SECONDS);

    return new Response(JSON.stringify({ token, exp }), {
      status: 200,
      headers: { ...CORS, "content-type": "application/json" },
    });
  } catch (e) {
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});
