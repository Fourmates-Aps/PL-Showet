/**
 * RSS rendering shared by the public feed (`podcast-feed`) and the private member
 * feed (`member-feed`).
 *
 * They differ in exactly two ways — which episodes they contain, and where each
 * `<enclosure>` points — so everything else lives here. Two hand-maintained
 * copies of a podcast feed would drift, and the drift would only show up in
 * somebody's podcast app days later.
 */

/** Channel-level settings. Env vars so the feed can be retitled without a deploy. */
export const SHOW_TITLE = Deno.env.get("PODCAST_TITLE") ?? "PL Showet";
/* `www` is canonical — the bare domain 307-redirects to it, and podcast apps
   should be given the address that answers directly. */
export const SHOW_LINK = Deno.env.get("PODCAST_LINK") ?? "https://www.plshowet.dk";
export const SHOW_DESCRIPTION = Deno.env.get("PODCAST_DESCRIPTION") ??
  "En podcast om verdens bedste liga: Premier League. Lyt til alle vores podcasts direkte fra vores egen platform.";
export const SHOW_AUTHOR = Deno.env.get("PODCAST_AUTHOR") ?? "PL Showet";
export const OWNER_NAME = Deno.env.get("PODCAST_OWNER_NAME") ?? "PL Showet";
/* Apple mails ownership verification here if the show is ever submitted to a
   directory. Must be an inbox the team actually controls. */
export const OWNER_EMAIL = Deno.env.get("PODCAST_OWNER_EMAIL") ?? "mail@premierleagueshowet.dk";
/* The welcome screen's hero image: 1440x1440, so it already satisfies the square
   1400-3000px requirement podcast directories impose. */
export const COVER_URL = Deno.env.get("PODCAST_COVER_URL") ?? "https://www.plshowet.dk/images/app/pls-hosts.png";
export const LANGUAGE = Deno.env.get("PODCAST_LANGUAGE") ?? "da-dk";
/** Shown for episodes with no description. */
export const NO_DESCRIPTION = Deno.env.get("PODCAST_NO_DESCRIPTION") ?? "No description";
export const COPYRIGHT = Deno.env.get("PODCAST_COPYRIGHT") ?? "© " + new Date().getFullYear() + " PL Showet";

export const esc = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** CDATA that survives a "]]>" appearing inside the text itself. */
export const cdata = (value: string) => "<![CDATA[" + value.replace(/\]\]>/g, "]]]]><![CDATA[>") + "]]>";

/** Plain text to the light HTML podcast apps render in show notes. */
export const toHtml = (value: string) => esc(value).replace(/\r?\n/g, "<br />\n");

/** RSS wants RFC 822 dates; `toUTCString()` is exactly that form. */
export const rfc822 = (value: string | null) => (value ? new Date(value).toUTCString() : new Date().toUTCString());

export interface ContentRow {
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

/** The public static rendition every asset carries — see /api/mux-static-renditions. */
export const publicAudioUrl = (playbackId: string) => "https://stream.mux.com/" + playbackId + "/audio.m4a";

/**
 * One `<item>`. `audioUrl` is supplied by the caller because that is the whole
 * difference between the feeds: the public one points straight at Mux, the member
 * one points at a redirect that signs a fresh url per download.
 */
export const renderItem = (row: ContentRow, audioUrl: string): string => {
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
       the back catalogue as brand new. The member feed uses the SAME guid, so a
       listener switching feeds keeps their played/unplayed state. */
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

  /* Podcast apps show `length` as the download size before a listener commits, and
     this catalogue spans roughly 800 KB clips to 240 MB episodes, so a placeholder
     would misinform. Falling back to zero covers the window between publishing and
     the rendition finishing — players then use the response's Content-Length. */
  const bytes = typeof row.audio_bytes === "number" && row.audio_bytes > 0 ? row.audio_bytes : 0;
  parts.push('      <enclosure url="' + esc(audioUrl) + '" length="' + bytes + '" type="audio/mp4" />');

  return "    <item>\n" + parts.join("\n") + "\n    </item>";
};

interface FeedOptions {
  title: string;
  selfUrl: string;
  items: string;
  /** Channel description override — the member feed explains a lapsed membership here. */
  description?: string;
  /** `<itunes:block>yes</itunes:block>`: keeps a private feed out of every directory. */
  block?: boolean;
}

export const renderFeed = ({ title, selfUrl, items, description, block = false }: FeedOptions): string =>
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">\n' +
  "  <channel>\n" +
  "    <title>" + esc(title) + "</title>\n" +
  "    <link>" + esc(SHOW_LINK) + "</link>\n" +
  '    <atom:link href="' + esc(selfUrl) + '" rel="self" type="application/rss+xml" />\n' +
  "    <description>" + esc(description ?? SHOW_DESCRIPTION) + "</description>\n" +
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
  (block ? "    <itunes:block>yes</itunes:block>\n" : "") +
  '    <itunes:category text="Sports">\n' +
  '      <itunes:category text="Soccer" />\n' +
  "    </itunes:category>\n" +
  '    <itunes:image href="' + esc(COVER_URL) + '" />\n' +
  "    <image>\n" +
  "      <url>" + esc(COVER_URL) + "</url>\n" +
  "      <title>" + esc(title) + "</title>\n" +
  "      <link>" + esc(SHOW_LINK) + "</link>\n" +
  "    </image>\n\n" +
  items +
  "\n\n  </channel>\n</rss>\n";

export const feedHeaders = {
  "Content-Type": "application/rss+xml; charset=utf-8",
  /* Podcast apps poll often; an hour keeps them current without hammering the database. */
  "Cache-Control": "public, max-age=3600",
  "Access-Control-Allow-Origin": "*",
};
