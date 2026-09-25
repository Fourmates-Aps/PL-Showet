import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2.57.4";
import { ContentRow, esc, feedHeaders, publicAudioUrl, renderFeed, renderItem, SHOW_TITLE } from "../_shared/podcastRss.ts";

/**
 * Public podcast RSS feed, rendered from the `content` table.
 *
 * This is the outbound half of the app: episodes are published once in the admin,
 * and any podcast app pointed at this URL picks them up on its own. No upload
 * step, and no third-party host in the middle.
 *
 * DEPLOY PUBLIC. Edge functions require an Authorization header by default; a
 * podcast app will never send one, so this must go out with `--no-verify-jwt`
 * (registered as `verify_jwt = false` in supabase/config.toml).
 *
 * Safety: the column list below is deliberate and mirrors `PUBLIC_CONTENT_COLUMNS`
 * in the app's `api/content.ts`. It omits `signed_playback_id` /
 * `video_signed_playback_id`, so a premium stream key cannot reach a public feed
 * even by accident. Premium rows are excluded by the query as well — two
 * independent guards, because this endpoint is world-readable. Members who want
 * premium episodes in a podcast app use their private feed (`member-feed`).
 *
 * Query params:
 *   ?episode=<id>  render a feed holding just that episode. Podcast apps follow
 *                  feeds, not episodes, so this is the only way to hand one
 *                  straight to a listener without making them find it in a list
 *                  of seventy. The three safety filters still apply, so a premium
 *                  id cannot be unlocked by guessing it.
 *   ?limit=<n>     cap the number of items
 */

/**
 * Deliberately the ANON key, not the service role.
 *
 * Everything this endpoint serves is already public, and `content` is readable by
 * anon (its RLS is `USING (true)`). Giving a world-readable endpoint a
 * service-role key would hand it the ability to read every table for no benefit.
 */
const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "");

/* Only ever these columns. See the note above before adding to this list. */
const FEED_COLUMNS = "id, title, description, image, duration, season, episode, created_at, playback_id, content_type, audio_bytes";

/**
 * The feed's own canonical address, used for `<atom:link rel="self">`.
 *
 * Not derived from the incoming request: inside the edge runtime that carries the
 * internal URL, which came out as `http://<ref>.supabase.co/podcast-feed` — wrong
 * scheme and missing the `/functions/v1` prefix. `SUPABASE_URL` is the real public
 * origin and is injected automatically.
 */
const SELF_URL = Deno.env.get("PODCAST_FEED_URL") ?? (Deno.env.get("SUPABASE_URL") ?? "") + "/functions/v1/podcast-feed";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (req.method !== "GET" && req.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405 });
  }

  const url = new URL(req.url);
  const limitParam = Number(url.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : undefined;
  const episodeParam = Number(url.searchParams.get("episode"));
  const episodeId = Number.isFinite(episodeParam) && episodeParam > 0 ? episodeParam : undefined;

  try {
    let query = supabase
      .from("content")
      .select(FEED_COLUMNS)
      /* Free, live episodes only. Premium belongs in the member feed. */
      .eq("published", true)
      .eq("hidden", false)
      .eq("premium", false)
      .order("created_at", { ascending: false });

    /* Narrowing, never widening: the published/hidden/premium filters above still
       stand, so an unknown or premium id simply returns nothing. */
    if (episodeId) query = query.eq("id", episodeId);
    if (limit) query = query.limit(limit);

    const { data, error } = await query;
    if (error) throw error;

    const rows = ((data ?? []) as unknown as ContentRow[]).filter((row) => !!row.playback_id);

    /* A single-episode feed is titled after the episode: it becomes its own entry
       in the listener's library, and "PL Showet" seventy times over would be
       unusable. The artwork stays the show cover, which is verified square and
       large enough — episode images are neither, and a directory would reject them. */
    const single = episodeId && rows.length === 1 ? rows[0] : null;
    const base = SELF_URL ?? url.origin + url.pathname;

    const xml = renderFeed({
      title: single ? single.title : SHOW_TITLE,
      selfUrl: single ? base + "?episode=" + single.id : base,
      items: rows.map((row) => renderItem(row, publicAudioUrl(row.playback_id))).join("\n\n"),
    });

    return new Response(req.method === "HEAD" ? null : xml, { status: 200, headers: feedHeaders });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<error>' + esc(message) + "</error>", {
      status: 500,
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    });
  }
});
