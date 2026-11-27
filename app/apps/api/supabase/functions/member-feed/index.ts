import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ContentRow, esc, feedHeaders, publicAudioUrl, renderFeed, renderItem, SHOW_DESCRIPTION, SHOW_TITLE } from "../_shared/podcastRss.ts";

/**
 * A member's private podcast feed: every episode, premium included.
 *
 * DEPLOY PUBLIC (`verify_jwt = false`). Podcast apps fetch feeds anonymously, so
 * the `key` in the url is the credential — one long random string per member,
 * handed out by `member-feed-link` and stored in a table no client can read.
 *
 * Entitlement is checked on EVERY fetch rather than baked into the key. A key
 * therefore never needs an expiry, survives a renewal, and stops unlocking premium
 * the moment a membership lapses. A lapsed member keeps the free catalogue instead
 * of an empty feed, so their subscription does not silently rot in their app.
 *
 * Premium enclosures point at `episode-audio`, which re-checks the key and signs a
 * fresh Mux url per download. Free enclosures point straight at Mux, exactly as
 * the public feed does — no reason to add a hop.
 *
 * Item guids match the public feed, so a listener moving from one to the other
 * keeps their played/unplayed state.
 *
 *   GET|HEAD ?key=<feed key>   ·   401 unknown key
 */

/* Mirrors the public feed's list, plus the flags needed to choose an enclosure.
   Signed playback ids are never selected here — this renders a url, and the
   signing happens in `episode-audio` behind its own entitlement check. */
const FEED_COLUMNS =
  "id, title, description, image, duration, season, episode, created_at, playback_id, content_type, audio_bytes, premium, video_premium";

const SELF_BASE = (Deno.env.get("SUPABASE_URL") ?? "") + "/functions/v1";

type MemberRow = ContentRow & { premium: boolean; video_premium: boolean };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  const url = new URL(req.url);
  const key = url.searchParams.get("key") ?? "";

  /* `?episode=<id>` narrows the feed to one episode, exactly as the public feed
     does. The button in the player sits on a specific episode, so handing over
     the whole 91-episode catalogue was surprising — this makes both feeds mean
     the same thing. Entitlement is unchanged: the filter narrows what a member
     may already see, it never widens it. */
  const episodeParam = Number(url.searchParams.get("episode"));
  const episodeId = Number.isFinite(episodeParam) && episodeParam > 0 ? episodeParam : undefined;

  try {
    if (!key) return new Response("Missing key", { status: 401, headers: { "Cache-Control": "no-store" } });

    const { data: keyRow } = await supabaseAdmin.from("member_feed_keys").select("user_id").eq("key", key).maybeSingle();
    if (!keyRow) return new Response("Unknown feed key", { status: 401, headers: { "Cache-Control": "no-store" } });

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("is_member, is_legacy_member")
      .eq("id", keyRow.user_id)
      .single();

    const entitled = !!(profile?.is_member || profile?.is_legacy_member);

    let query = supabaseAdmin
      .from("content")
      .select(FEED_COLUMNS)
      .eq("published", true)
      .eq("hidden", false)
      .order("created_at", { ascending: false });

    /* Without a membership this degrades to exactly the public catalogue. */
    if (!entitled) query = query.eq("premium", false);

    /* Applied after the entitlement filter, so asking for a premium episode
       without a membership yields an empty feed rather than the episode. */
    if (episodeId) query = query.eq("id", episodeId);

    const { data, error } = await query;
    if (error) throw error;

    const rows = ((data ?? []) as unknown as MemberRow[]).filter((row) => !!row.playback_id);

    const items = rows
      .map((row) => {
        const paywalled = row.premium || row.video_premium;
        const audioUrl = paywalled ? `${SELF_BASE}/episode-audio?key=${encodeURIComponent(key)}&id=${row.id}` : publicAudioUrl(row.playback_id);
        return renderItem(row, audioUrl);
      })
      .join("\n\n");

    /* A single-episode feed is titled after the episode, as the public feed does:
       it becomes its own entry in the listener's library, and "PL Showet
       (Medlem)" repeated per episode would be unusable. */
    const single = episodeId && rows.length === 1 ? rows[0] : null;
    const selfUrl = `${SELF_BASE}/member-feed?key=${encodeURIComponent(key)}`;

    const xml = renderFeed({
      /* Named so it is distinguishable from the public show in a library — a
         member may well follow both. */
      title: single ? single.title : SHOW_TITLE + " (Medlem)",
      selfUrl: single ? `${selfUrl}&episode=${single.id}` : selfUrl,
      items,
      description: entitled
        ? SHOW_DESCRIPTION + " Dit personlige medlemsfeed med adgang til alt indhold."
        : SHOW_DESCRIPTION + " Premium-afsnit kræver et aktivt medlemskab — de vises igen, så snart dit medlemskab er aktivt.",
      /* Never let a directory index a per-member url. */
      block: true,
    });

    return new Response(req.method === "HEAD" ? null : xml, {
      status: 200,
      headers: {
        ...feedHeaders,
        /* Personal and entitlement-dependent: it must not be cached by a shared
           proxy, and it must not outlive a membership ending. */
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<error>' + esc(message) + "</error>", {
      status: 500,
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    });
  }
});
