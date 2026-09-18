import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2.57.4";

/**
 * Public podcast RSS feed, rendered from the `content` table.
 *
 * This is the outbound half of the app: episodes are published once in the
 * admin, and any podcast app pointed at this URL picks them up on its own. No
 * upload step, and no third-party host in the middle.
 *
 * DEPLOY PUBLIC. Edge functions require an Authorization header by default; a
 * podcast app will never send one, so this must go out with `--no-verify-jwt`
 * or it is unreadable to every client that matters.
 *
 * Safety: the column list below is deliberate and mirrors `PUBLIC_CONTENT_COLUMNS`
 * in the app's `api/content.ts`. It omits `signed_playback_id` /
 * `video_signed_playback_id`, so a premium stream key cannot reach a public feed
 * even by accident. Premium rows are excluded by the query as well — two
 * independent guards, because this endpoint is world-readable.
 *
 * Query params:
 *   ?episode=<id>  render a feed holding just that episode. Podcast apps follow
 *                  feeds, not episodes, so this is the only way to hand one
 *                  straight to a listener without making them find it in a list
 *                  of seventy. The three safety filters still apply, so a
 *                  premium id cannot be unlocked by guessing it.
 *   ?limit=<n>     cap the number of items
 */

/**
 * Deliberately the ANON key, not the service role.
 *
 * Everything this endpoint serves is already public, and `content` is readable
 * by anon (its RLS is `USING (true)`, which is what the app's own anon reads in
 * `api/content.ts` rely on). Giving a world-readable endpoint a service-role key
 * would hand it the ability to read every table in the project for no benefit.
 *
 * Both variables are injected into every edge function by Supabase, so there is
 * nothing to configure. Keeping the client inline also makes this file
 * self-contained, which is what lets it be deployed by pasting into the
 * dashboard rather than needing the CLI.
 */
const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_ANON_KEY") ?? "",
);

/* Only ever these columns. See the note above before adding to this list. */
const FEED_COLUMNS =
  "id, title, description, image, duration, season, episode, created_at, playback_id, content_type, audio_bytes";

/** Channel-level settings. Env vars so the feed can be retitled without a deploy. */
const SHOW_TITLE = Deno.env.get("PODCAST_TITLE") ?? "PL Showet";
/* `www` is canonical — the bare domain 307-redirects to it, and podcast apps
   should be given the address that answers directly. */
const SHOW_LINK = Deno.env.get("PODCAST_LINK") ?? "https://www.plshowet.dk";
const SHOW_DESCRIPTION = Deno.env.get("PODCAST_DESCRIPTION") ??
  "En podcast om verdens bedste liga: Premier League. Lyt til alle vores podcasts direkte fra vores egen platform.";
const SHOW_AUTHOR = Deno.env.get("PODCAST_AUTHOR") ?? "PL Showet";
const OWNER_NAME = Deno.env.get("PODCAST_OWNER_NAME") ?? "PL Showet";
/* Apple mails ownership verification here if the show is ever submitted to a
   directory. Must be an inbox the team actually controls. */
const OWNER_EMAIL = Deno.env.get("PODCAST_OWNER_EMAIL") ?? "mail@premierleagueshowet.dk";
/* The welcome screen's hero image: 1440x1440, so it already satisfies the
   square 1400-3000px requirement podcast directories impose. Verified to
   return 200 image/png. */
const COVER_URL = Deno.env.get("PODCAST_COVER_URL") ?? "https://www.plshowet.dk/images/app/pls-hosts.png";
const LANGUAGE = Deno.env.get("PODCAST_LANGUAGE") ?? "da-dk";
/** Shown for episodes with no description. "Ingen beskrivelse" if you want Danish. */
const NO_DESCRIPTION = Deno.env.get("PODCAST_NO_DESCRIPTION") ?? "No description";
const COPYRIGHT = Deno.env.get("PODCAST_COPYRIGHT") ?? "© " + new Date().getFullYear() + " PL Showet";

/**
 * The feed's own canonical address, used for `<atom:link rel="self">`.
 *
 * Not derived from the incoming request: inside the edge runtime that carries
 * the internal URL, which came out as `http://<ref>.supabase.co/podcast-feed` —
 * wrong scheme and missing the `/functions/v1` prefix. `SUPABASE_URL` is the
 * real public origin and is injected automatically, so it is the reliable base.
 *
 * Override with PODCAST_FEED_URL once the feed is served from plshowet.dk;
 * podcast apps treat this as the subscription URL, so it must be the address
 * listeners actually use.
 */
const SELF_URL = Deno.env.get("PODCAST_FEED_URL") ??
  (Deno.env.get("SUPABASE_URL") ?? "") + "/functions/v1/podcast-feed";

const esc = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** CDATA that survives a "]]>" appearing inside the text itself. */
const cdata = (value: string) => "<![CDATA[" + value.replace(/\]\]>/g, "]]]]><![CDATA[>") + "]]>";

/** Plain text to the light HTML podcast apps render in show notes. */
const toHtml = (value: string) => esc(value).replace(/\r?\n/g, "<br />\n");

/** RSS wants RFC 822 dates; `toUTCString()` is exactly that form. */
const rfc822 = (value: string | null) => (value ? new Date(value).toUTCString() : new Date().toUTCString());

interface ContentRow {
  id: number;
  title: string;
  description: string | null;
  image: string | null;
  duration: number;
  season: number | null;
  episode: number | null;
  created_at: string;
  playback_id: string;
  content_type: string;
  audio_bytes: number | null;
}

const renderItem = (row: ContentRow): string => {
  /* The static rendition enabled on every asset — see /api/mux-static-renditions.
     Video episodes expose their audio track at the same path. */
  const audioUrl = "https://stream.mux.com/" + row.playback_id + "/audio.m4a";
  /* Some rows carry no description. An empty <description> upsets validators and
     renders as a blank episode page, so a placeholder stands in — but only for
     <description>. `content:encoded` is show notes, and inventing notes that do
     not exist would be worse than having none. */
  const written = row.description?.trim() ?? "";
  const description = written || NO_DESCRIPTION;

  const parts = [
    "      <title>" + esc(row.title) + "</title>",
    "      <description>" + cdata(description) + "</description>",
    "      <link>" + esc(SHOW_LINK + "/episode/" + row.id) + "</link>",
    /* Stable forever and never a URL, so the episode keeps its identity even if
       links or hosting change. Re-deriving this later would make every app treat
       the back catalogue as brand new. */
    '      <guid isPermaLink="false">plshowet-podcast-' + row.id + "</guid>",
    "      <pubDate>" + rfc822(row.created_at) + "</pubDate>",
    "      <itunes:author>" + esc(SHOW_AUTHOR) + "</itunes:author>",
    "      <itunes:duration>" + Math.max(0, Math.round(row.duration ?? 0)) + "</itunes:duration>",
    "      <itunes:explicit>false</itunes:explicit>",
  ];

  if (row.image) parts.push('      <itunes:image href="' + esc(row.image) + '" />');
  if (row.season != null) parts.push("      <itunes:season>" + row.season + "</itunes:season>");
  if (row.episode != null) parts.push("      <itunes:episode>" + row.episode + "</itunes:episode>");
  if (written) parts.push("      <content:encoded>" + cdata(toHtml(written)) + "</content:encoded>");

  /* Podcast apps show `length` as the download size before a listener commits,
     and this catalogue spans roughly 800 KB clips to 240 MB episodes, so a
     placeholder would misinform. The real figure comes from Mux and is stored on
     the row by the static-rendition backfill. Falling back to zero covers the
     window between an episode being published and its rendition finishing —
     every major player then falls back to the response's own Content-Length. */
  const bytes = typeof row.audio_bytes === "number" && row.audio_bytes > 0 ? row.audio_bytes : 0;
  parts.push('      <enclosure url="' + esc(audioUrl) + '" length="' + bytes + '" type="audio/mp4" />');

  return "    <item>\n" + parts.join("\n") + "\n    </item>";
};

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
      /* Free, live episodes only. Premium belongs in a token-gated feed. */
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
       large enough — episode images are neither, and a directory would reject
       them. */
    const single = episodeId && rows.length === 1 ? rows[0] : null;
    const channelTitle = single ? single.title : SHOW_TITLE;
    const base = SELF_URL ?? url.origin + url.pathname;
    const selfUrl = single ? base + "?episode=" + single.id : base;

    const items = rows.map(renderItem).join("\n\n");

    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">\n' +
      "  <channel>\n" +
      "    <title>" + esc(channelTitle) + "</title>\n" +
      "    <link>" + esc(SHOW_LINK) + "</link>\n" +
      '    <atom:link href="' + esc(selfUrl) + '" rel="self" type="application/rss+xml" />\n' +
      "    <description>" + esc(SHOW_DESCRIPTION) + "</description>\n" +
      "    <language>" + esc(LANGUAGE) + "</language>\n" +
      "    <copyright>" + esc(COPYRIGHT) + "</copyright>\n" +
      "    <lastBuildDate>" + new Date().toUTCString() + "</lastBuildDate>\n" +
      "    <itunes:author>" + esc(SHOW_AUTHOR) + "</itunes:author>\n" +
      "    <itunes:owner>\n" +
      "      <itunes:name>" + esc(OWNER_NAME) + "</itunes:name>\n" +
      "      <itunes:email>" + esc(OWNER_EMAIL) + "</itunes:email>\n" +
      "    </itunes:owner>\n" +
      "    <itunes:explicit>false</itunes:explicit>\n" +
      "    <itunes:type>episodic</itunes:type>\n" +
      '    <itunes:category text="Sports">\n' +
      '      <itunes:category text="Soccer" />\n' +
      "    </itunes:category>\n" +
      '    <itunes:image href="' + esc(COVER_URL) + '" />\n' +
      "    <image>\n" +
      "      <url>" + esc(COVER_URL) + "</url>\n" +
      "      <title>" + esc(channelTitle) + "</title>\n" +
      "      <link>" + esc(SHOW_LINK) + "</link>\n" +
      "    </image>\n\n" +
      items +
      "\n\n  </channel>\n</rss>\n";

    return new Response(req.method === "HEAD" ? null : xml, {
      status: 200,
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        /* Podcast apps poll often; an hour keeps them current without hammering
           the database. */
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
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
