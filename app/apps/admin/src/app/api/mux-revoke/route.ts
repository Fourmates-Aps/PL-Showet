import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Deletes the PUBLIC Mux playback id of premium episodes — the step that actually
 * paywalls them — and records `public_revoked_at` in the same pass.
 *
 * Both halves matter. Deleting the id in Mux makes the stream unreachable; writing
 * `public_revoked_at` is what tells the app and the website that the safety net is
 * gone, so `resolvePlayback` stops offering the public url as a fallback and shows
 * a real error instead of handing a member a dead link. Doing one without the
 * other leaves the clients lying about what they can play.
 *
 * THIS IS ONE-WAY. Mux issues a brand-new id if one is ever added back, so the old
 * url can never be restored — recovery means writing a new id onto the row.
 *
 * Refuses to touch a row unless all of these hold, because each one would
 * otherwise break something a listener can see:
 *   • the row is premium (a free episode must keep streaming publicly);
 *   • it has a signed playback id, or members lose the episode entirely;
 *   • it has a preview playback id AND that preview actually streams, or
 *     non-members get a paywall where a 30-second taster should be;
 *   • its `image` is not an image.mux.com url built on the very id being deleted,
 *     which would take the artwork down with it (free highlight rows store exactly
 *     that kind of url, so this bites if one is ever made premium).
 *
 * Idempotent: a row with `public_revoked_at` already set is skipped, so re-running
 * after a timeout is safe.
 *
 * Query params:
 *   ?contentId=<id>   one episode (else every premium row)
 *   ?offset=<n>       resume point — pass the previous nextOffset
 *   ?limit=<n>        stop after n rows
 *   ?dryRun=false     ACTUALLY DELETE. Defaults to true: a plain call only reports.
 *
 * POST only. Clerk-authenticated. Uses the Mux API + the Supabase service role.
 */

type Row = {
  id: number;
  title: string;
  image: string | null;
  premium: boolean;
  video_premium: boolean;
  playback_id: string;
  video_playback_id: string | null;
  signed_playback_id: string | null;
  video_signed_playback_id: string | null;
  preview_playback_id: string | null;
  public_revoked_at: string | null;
};

const MUX_BASE = "https://api.mux.com/video/v1";
const TIME_BUDGET_MS = 22_000;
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

/** The preview a non-member will be left with — verified rather than assumed. */
async function previewPlays(previewPlaybackId: string): Promise<boolean> {
  try {
    const res = await fetch(`https://stream.mux.com/${previewPlaybackId}.m3u8`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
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
  /* Destructive, so the default is the safe one: only `dryRun=false` deletes. */
  const dryRun = url.searchParams.get("dryRun") !== "false";
  const limitParam = Number(url.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : DEFAULT_WINDOW;
  const offsetParam = Number(url.searchParams.get("offset"));
  const offset = Number.isFinite(offsetParam) && offsetParam > 0 ? offsetParam : 0;

  try {
    let query = supabase
      .from("content")
      .select(
        "id, title, image, premium, video_premium, playback_id, video_playback_id, signed_playback_id, video_signed_playback_id, preview_playback_id, public_revoked_at",
      )
      .order("id", { ascending: true });

    if (contentId) {
      query = query.eq("id", Number(contentId));
    } else {
      query = query.or("premium.eq.true,video_premium.eq.true").range(offset, offset + limit - 1);
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as Row[];
    const results: Array<Record<string, unknown>> = [];
    const startedAt = Date.now();
    let revoked = 0;
    let refused = 0;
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
        if (row.public_revoked_at) {
          log.skipped = `already revoked at ${row.public_revoked_at}`;
          alreadyDone++;
          results.push(log);
          continue;
        }

        /* Every guard, checked before anything is deleted. */
        const refusals: string[] = [];
        if (!row.premium && !row.video_premium) refusals.push("row is not premium");
        if (row.premium && !row.signed_playback_id) refusals.push("no signed_playback_id — members would lose it");
        if ((row.premium || row.video_premium) && row.video_playback_id && !row.video_signed_playback_id) {
          refusals.push("video track has no signed id");
        }
        if (!row.preview_playback_id) refusals.push("no preview clip — non-members would get nothing");
        if (row.image && /image\.mux\.com/.test(row.image) && row.image.includes(row.playback_id)) {
          refusals.push("row.image is built on the playback id being deleted");
        }
        if (row.preview_playback_id && !(await previewPlays(row.preview_playback_id))) {
          refusals.push("preview clip does not stream");
        }

        if (refusals.length > 0) {
          log.refused = refusals;
          refused++;
          results.push(log);
          continue;
        }

        if (dryRun) {
          log.wouldRevoke = {
            audio: row.premium ? row.playback_id : null,
            video: (row.premium || row.video_premium) && row.video_playback_id ? row.video_playback_id : null,
          };
          revoked++;
          results.push(log);
          continue;
        }

        /* Audio: only when the whole episode is premium. A `video_premium` row's
           audio is free and must keep working, in the app and in the RSS feed. */
        if (row.premium) {
          const assetId = await getAssetId(row.playback_id);
          await muxFetch(`/assets/${assetId}/playback-ids/${row.playback_id}`, { method: "DELETE" });
          log.audioRevoked = row.playback_id;
        }

        if ((row.premium || row.video_premium) && row.video_playback_id) {
          const assetId = await getAssetId(row.video_playback_id);
          await muxFetch(`/assets/${assetId}/playback-ids/${row.video_playback_id}`, { method: "DELETE" });
          log.videoRevoked = row.video_playback_id;
        }

        /* Same pass, so the clients can never be left believing the public url works. */
        const { error: updateError } = await supabase.from("content").update({ public_revoked_at: new Date().toISOString() }).eq("id", row.id);
        if (updateError) throw updateError;

        log.publicRevokedAt = true;
        revoked++;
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
      revoked,
      refused,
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
