import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { DOWNLOAD_TTL_SECONDS, loadSigningKey, signMuxJwt } from "../_shared/muxJwt.ts";

/**
 * Hands a podcast app the audio for one premium episode, if the feed key it came
 * from still belongs to a paying member.
 *
 * DEPLOY PUBLIC (`verify_jwt = false`). Apple Podcasts and Pocket Casts download
 * enclosures anonymously — they cannot send a Supabase JWT — so the `key` in the
 * url is the credential. That is why every request re-checks entitlement here
 * rather than trusting the feed that produced the link.
 *
 * Why a redirect instead of putting the Mux url straight in the feed: a signed Mux
 * url has to expire, and a feed is fetched once and downloaded from later, so an
 * embedded token would be dead on arrival. This endpoint is stable, and each
 * request mints a fresh short-lived url — which also means a membership that
 * lapses stops working immediately, even for a feed the app already has.
 *
 *   GET|HEAD ?key=<feed key>&id=<content id>
 *     302 → https://stream.mux.com/<signed id>/audio.m4a?token=…
 *     401 unknown key · 403 not a member · 404 no such premium episode
 *
 * HEAD matters: podcast apps ask for the size before downloading, and answering
 * only GET makes some of them treat the episode as broken.
 */

const deny = (status: number, message: string) =>
  new Response(message, { status, headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (req.method !== "GET" && req.method !== "HEAD") return deny(405, "Method not allowed");

  try {
    const url = new URL(req.url);
    const key = url.searchParams.get("key") ?? "";
    const id = Number(url.searchParams.get("id"));
    if (!key || !Number.isFinite(id) || id <= 0) return deny(400, "Missing key or id");

    const { data: keyRow } = await supabaseAdmin.from("member_feed_keys").select("user_id").eq("key", key).maybeSingle();
    if (!keyRow) return deny(401, "Unknown feed key");

    /* Live entitlement check — the whole point of routing downloads through here. */
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("is_member, is_legacy_member")
      .eq("id", keyRow.user_id)
      .single();

    if (!(profile?.is_member || profile?.is_legacy_member)) return deny(403, "Membership required");

    const { data: row } = await supabaseAdmin
      .from("content")
      .select("id, premium, video_premium, signed_playback_id, playback_id, published, hidden")
      .eq("id", id)
      .maybeSingle();

    if (!row || !row.published || row.hidden) return deny(404, "Episode not found");

    /* Free episodes are not served through here — their public url is in the feed
       already, and signing them would add latency for nothing. */
    if (!row.premium && !row.video_premium) return deny(404, "Episode is not premium");
    if (!row.signed_playback_id) return deny(404, "Episode has no signed playback id");

    const { keyId, key: signingKey } = await loadSigningKey();
    const { token } = await signMuxJwt(row.signed_playback_id, keyId, signingKey, DOWNLOAD_TTL_SECONDS);

    /* Fire and forget: a failed timestamp must never cost someone their download. */
    supabaseAdmin
      .from("member_feed_keys")
      .update({ last_used_at: new Date().toISOString() })
      .eq("key", key)
      .then(() => {});

    const target = `https://stream.mux.com/${row.signed_playback_id}/audio.m4a?token=${token}`;

    /* 302, not 301: the target carries an expiring token, so it must never be
       cached or remembered as permanent by a client or a CDN. */
    return new Response(null, {
      status: 302,
      headers: {
        Location: target,
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (e) {
    return deny(500, e instanceof Error ? e.message : "Unknown error");
  }
});
