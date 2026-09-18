// Mints a short-lived Mux playback JWT for signed (premium) content, but only for
// entitled members. The caller's Supabase JWT is verified at the gateway (verify_jwt)
// and again here to resolve the user; entitlement is read server-side from `profiles`.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemToDer(pem: string): Uint8Array {
  const body = pem
    .replace(/-----BEGIN [^-]+-----/, "")
    .replace(/-----END [^-]+-----/, "")
    .replace(/\s+/g, "");
  const bin = atob(body);
  const der = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) der[i] = bin.charCodeAt(i);
  return der;
}

async function importSigningKey(base64Key: string): Promise<CryptoKey> {
  // Mux gives the private key base64-encoded; decoding yields a PKCS8 PEM string.
  const der = pemToDer(atob(base64Key));
  return await crypto.subtle.importKey(
    "pkcs8",
    der.buffer.slice(der.byteOffset, der.byteOffset + der.byteLength) as ArrayBuffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

/**
 * How long a playback token stays valid.
 *
 * Was one hour, which is shorter than the catalogue: several episodes run past
 * two hours (the longest is ~2h40m), so a listener could be cut off mid-episode
 * with nothing to refresh the url. Once premium public playback ids are revoked
 * there is no fallback stream to absorb that, so the token has to outlive a full
 * listen plus pauses — and a cast session, which is signed once at its start.
 *
 * It is also the window in which a copied url keeps working, so this is a
 * balance rather than "as long as possible".
 */
const TOKEN_TTL_SECONDS = 6 * 60 * 60;

async function signMuxJwt(playbackId: string, keyId: string, key: CryptoKey, ttlSeconds: number) {
  const enc = new TextEncoder();
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const header = b64url(enc.encode(JSON.stringify({ alg: "RS256", typ: "JWT", kid: keyId })));
  const payload = b64url(enc.encode(JSON.stringify({ sub: playbackId, aud: "v", exp })));
  const data = `${header}.${payload}`;
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(data));
  return { token: `${data}.${b64url(new Uint8Array(sig))}`, exp };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: CORS });

  try {
    const keyId = Deno.env.get("MUX_SIGNING_KEY_ID");
    const signingKey = Deno.env.get("MUX_SIGNING_KEY");
    if (!keyId || !signingKey) return res.error(new Error("Missing Mux signing key"), 500);

    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
    if (userErr || !userData.user) return res.error(new Error("Unauthorized"), 401);

    const { contentId, kind } = await req.json().catch(() => ({}));
    if (!contentId || (kind !== "audio" && kind !== "video")) {
      return res.error(new Error("Missing contentId or kind"), 400);
    }

    const { data: content } = await supabaseAdmin
      .from("content")
      .select("premium, video_premium, signed_playback_id, video_signed_playback_id")
      .eq("id", contentId)
      .single()
      .throwOnError();

    const c = content as unknown as {
      premium: boolean;
      video_premium: boolean;
      signed_playback_id: string | null;
      video_signed_playback_id: string | null;
    };

    const playbackId = kind === "video" ? c.video_signed_playback_id : c.signed_playback_id;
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

    const key = await importSigningKey(signingKey);
    const { token, exp } = await signMuxJwt(playbackId, keyId, key, TOKEN_TTL_SECONDS);

    return new Response(JSON.stringify({ token, exp }), {
      status: 200,
      headers: { ...CORS, "content-type": "application/json" },
    });
  } catch (e) {
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});
