import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Builds the short PUBLIC preview clip that non-members get for a premium episode.
 *
 * Why a separate asset: a premium episode's public playback id streams the whole
 * thing to anyone who reads it from the API, and the 30-second paywall in the
 * players is a client-side clock, not a boundary. A clip is a real boundary —
 * the file simply does not contain the rest of the episode. Once every premium
 * row has one, /api/mux-backfill?revoke=true can delete the full asset's public
 * playback id and the episode stops being freely streamable.
 *
 * Purely additive: this route creates NEW assets and never touches the source
 * asset, its playback ids, or anything the app streams today.
 *
 * Each clip is created with:
 *   • `playback_policies: ["public"]` — a preview is meant to be open; it needs no
 *     token, so signed-out visitors and the public RSS feed can both use it.
 *   • `video_quality: "basic"` — free encoding, and a 30-second taster does not
 *     need a better tier than the source it is cut from.
 *   • `static_renditions: [{ resolution: "audio-only" }]` — podcast apps cannot
 *     read HLS, so the preview needs a real `audio.m4a` for the feed's
 *     <enclosure>. Without this the clip is streamable but not downloadable.
 *
 * Two passes, because Mux encodes asynchronously and Vercel caps a route at 30s
 * (see vercel.json): the first call creates the clip and records
 * `preview_asset_id`; a later call finds that asset `ready` and records its
 * public `preview_playback_id`. The playback id is deliberately NOT stored until
 * the clip is ready, so a client can never be handed a preview that cannot play.
 *
 * Long runs page the same way as /api/mux-static-renditions: the route stops
 * before the deadline and returns `nextOffset` to resume from; `null` means done.
 *
 * Query params:
 *   ?contentId=<id>  process a single episode (else every premium row)
 *   ?offset=<n>      resume from this position — pass the previous nextOffset
 *   ?limit=<n>       stop after n rows — use this to trial a handful first
 *   ?dryRun=true     report what would happen and change nothing
 *
 * Note: a row whose premium VIDEO lives in a separate asset would need a second
 * clip from `video_playback_id`. No row is shaped that way today (every premium
 * row serves both from `playback_id`), so this deliberately handles one asset per
 * row rather than carrying untested code for a case that does not exist.
 *
 * POST only. Clerk-authenticated. Uses the Mux API + the Supabase service role.
 */

type Row = {
  id: number;
  title: string;
  playback_id: string;
  preview_seconds: number | null;
  preview_asset_id: string | null;
  preview_playback_id: string | null;
};

const MUX_BASE = "https://api.mux.com/video/v1";

/** A preview needs a downloadable `audio.m4a`, not a video rendition. */
const AUDIO_RESOLUTION = "audio-only";

/** Used when a row has no `preview_seconds` of its own. */
const DEFAULT_PREVIEW_SECONDS = 30;

/** Stop and hand back a resume point once a run has taken this long. */
const TIME_BUDGET_MS = 22_000;

/** Rows per window when no explicit limit is given. */
const DEFAULT_WINDOW = 25;

function muxHeaders() {
  const id = process.env.MUX_TOKEN_ID;
  const secret = process.env.MUX_TOKEN_SECRET;
  if (!id || !secret) throw new Error("Missing MUX_TOKEN_ID / MUX_TOKEN_SECRET");
  const creds = Buffer.from(`${id}:${secret}`).toString("base64");
  return { Authorization: `Basic ${creds}`, "Content-Type": "application/json" };
}

async function muxFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${MUX_BASE}${path}`, { ...init, headers: muxHeaders() });
  if (!res.ok) throw new Error(`Mux ${init?.method ?? "GET"} ${path} -> ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

/** Resolve the asset id that owns a playback id. */
async function getAssetId(playbackId: string): Promise<string> {
  const json = await muxFetch(`/playback-ids/${playbackId}`);
  const assetId = json?.data?.object?.id;
  if (!assetId || json?.data?.object?.type !== "asset") {
    throw new Error(`playback id ${playbackId} is not attached to an asset`);
  }
  return assetId;
}

interface MuxAsset {
  status?: string;
  duration?: number;
  playback_ids?: Array<{ id?: string; policy?: string }>;
  static_renditions?: { files?: Array<{ name?: string; resolution?: string; status?: string }> };
  errors?: unknown;
}

const publicPlaybackId = (asset: MuxAsset) => asset.playback_ids?.find((p) => p.policy === "public" && p.id)?.id ?? null;

const hasAudioRendition = (asset: MuxAsset) =>
  (asset.static_renditions?.files ?? []).some((f) => f.name === "audio.m4a" || f.resolution === AUDIO_RESOLUTION);

/** Creates the clip. Mux returns immediately; the asset encodes in the background. */
async function createPreviewClip(sourceAssetId: string, seconds: number): Promise<string> {
  const json = await muxFetch(`/assets`, {
    method: "POST",
    body: JSON.stringify({
      inputs: [{ url: `mux://assets/${sourceAssetId}`, start_time: 0, end_time: seconds }],
      playback_policies: ["public"],
      video_quality: "basic",
      static_renditions: [{ resolution: AUDIO_RESOLUTION }],
    }),
  });
  const id = json?.data?.id;
  if (!id) throw new Error(`no asset id returned for clip of ${sourceAssetId}`);
  return id;
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return Response.json({ error: "Missing Supabase service config" }, { status: 500 });
  }
  const supabase = createClient(supabaseUrl, serviceKey);

  const url = new URL(req.url);
  const contentId = url.searchParams.get("contentId");
  const dryRun = url.searchParams.get("dryRun") === "true";
  const limitParam = Number(url.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : DEFAULT_WINDOW;
  const offsetParam = Number(url.searchParams.get("offset"));
  const offset = Number.isFinite(offsetParam) && offsetParam > 0 ? offsetParam : 0;

  try {
    let query = supabase
      .from("content")
      .select("id, title, playback_id, preview_seconds, preview_asset_id, preview_playback_id")
      .order("id", { ascending: true });

    if (contentId) {
      query = query.eq("id", Number(contentId));
    } else {
      /* Every premium row, published or not — an unpublished premium episode
         still needs its preview ready before it goes live. */
      query = query.or("premium.eq.true,video_premium.eq.true").range(offset, offset + limit - 1);
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as Row[];
    const results: Array<Record<string, unknown>> = [];
    const startedAt = Date.now();
    let createdClips = 0;
    let storedPlaybackIds = 0;
    let pending = 0;
    let alreadyDone = 0;
    let failed = 0;
    let ranOutOfTime = false;

    for (const row of rows) {
      if (Date.now() - startedAt > TIME_BUDGET_MS) {
        ranOutOfTime = true;
        break;
      }

      const log: Record<string, unknown> = { id: row.id, title: row.title };

      try {
        if (row.preview_playback_id) {
          log.skipped = "preview already live";
          alreadyDone++;
          results.push(log);
          continue;
        }

        const seconds = row.preview_seconds && row.preview_seconds > 0 ? row.preview_seconds : DEFAULT_PREVIEW_SECONDS;

        /* Second pass: the clip exists, so pick up its playback id once ready. */
        if (row.preview_asset_id) {
          const asset = (await muxFetch(`/assets/${row.preview_asset_id}`))?.data as MuxAsset;
          log.clipStatus = asset?.status;

          if (asset?.status === "ready") {
            const playbackId = publicPlaybackId(asset);
            if (!playbackId) throw new Error("clip is ready but has no public playback id");

            /* A clip made before this route existed may lack the rendition the
               feed needs; add it rather than rebuilding the clip. */
            if (!hasAudioRendition(asset)) {
              if (!dryRun) {
                await muxFetch(`/assets/${row.preview_asset_id}/static-renditions`, {
                  method: "POST",
                  body: JSON.stringify({ resolution: AUDIO_RESOLUTION }),
                });
              }
              log.addedAudioRendition = true;
            }

            if (!dryRun) {
              const { error: updateError } = await supabase.from("content").update({ preview_playback_id: playbackId }).eq("id", row.id);
              if (updateError) throw updateError;
            }
            log.storedPreviewPlaybackId = playbackId;
            log.clipDuration = asset.duration;
            storedPlaybackIds++;
          } else if (asset?.status === "errored") {
            throw new Error(`clip errored: ${JSON.stringify(asset.errors ?? {})}`);
          } else {
            log.waiting = "clip still encoding — run again shortly";
            pending++;
          }

          results.push(log);
          continue;
        }

        /* First pass: cut the clip. */
        if (!row.playback_id) throw new Error("row has no playback_id");
        const sourceAssetId = await getAssetId(row.playback_id);

        if (dryRun) {
          log.wouldCreateClip = { sourceAssetId, seconds };
          createdClips++;
          results.push(log);
          continue;
        }

        const clipAssetId = await createPreviewClip(sourceAssetId, seconds);
        const { error: updateError } = await supabase.from("content").update({ preview_asset_id: clipAssetId }).eq("id", row.id);
        if (updateError) throw updateError;

        log.createdClip = clipAssetId;
        log.seconds = seconds;
        /* Deliberately no preview_playback_id yet — it is stored once ready. */
        log.clipStatus = "preparing";
        createdClips++;
      } catch (e) {
        log.error = e instanceof Error ? e.message : "Unknown error";
        failed++;
      }

      results.push(log);
    }

    const hasMore = contentId ? false : ranOutOfTime || rows.length === limit;
    const nextOffset = hasMore ? offset + results.length : null;

    return Response.json({
      processed: results.length,
      createdClips,
      storedPlaybackIds,
      pending,
      alreadyDone,
      failed,
      dryRun,
      offset,
      nextOffset,
      stoppedEarly: ranOutOfTime,
      elapsedMs: Date.now() - startedAt,
      results,
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Unknown error" }, { status: 500 });
  }
}
