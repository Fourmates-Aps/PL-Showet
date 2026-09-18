import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Adds a downloadable `audio-only` static rendition (an `audio.m4a`) to episodes
 * that don't have one yet.
 *
 * Why: podcast apps cannot read HLS. An RSS <enclosure> has to point at a real
 * file, so every episode that should appear in the public feed needs this. New
 * uploads get it automatically (see /api/mux-upload); this is the one-time pass
 * over everything that already exists.
 *
 * Purely additive on the Mux side — it never touches playback ids or the HLS
 * stream, so the app keeps streaming exactly as before.
 *
 * The one database write is `content.audio_bytes`: when a rendition has finished
 * encoding, Mux reports its `filesize`, and that number is the RSS <enclosure
 * length> the feed needs. It is recorded here because this route is already
 * making the call that returns it. Nothing else is ever written, and a dry run
 * writes nothing at all. A freshly created rendition has no size yet, so the
 * size is captured by re-running once encoding finishes.
 *
 * Vercel caps this app's routes at 30s (see vercel.json), and a full pass is
 * roughly three Mux round-trips per episode, so the whole catalog cannot be done
 * in one request. The route therefore works through the list in windows: it
 * stops before the deadline and hands back `nextOffset`, and calling it again
 * with that offset resumes exactly where it left off. `nextOffset: null` means
 * finished. Running locally hits no deadline, but the paging works the same.
 *
 * Query params:
 *   ?contentId=<id>  process a single episode (else the whole public catalog)
 *   ?offset=<n>      resume from this position — pass the previous nextOffset
 *   ?limit=<n>       stop after n rows — use this to trial a handful first
 *   ?dryRun=true     report what would happen and change nothing
 *   ?includePremium=true
 *                    also process premium episodes. Off by default: premium
 *                    audio belongs in a token-gated feed, not the public one,
 *                    and rows whose public playback id was revoked by
 *                    /api/mux-backfill have no public m4a to serve anyway.
 *
 * POST only. Clerk-authenticated. Uses the Mux API + the Supabase service role.
 */

type Row = {
  id: number;
  title: string;
  premium: boolean;
  playback_id: string;
  audio_bytes: number | null;
};

const MUX_BASE = "https://api.mux.com/video/v1";

/** What we ask Mux for: a single `audio.m4a`, no video rendition. */
const AUDIO_RESOLUTION = "audio-only";

/**
 * Stop and hand back a resume point once a run has taken this long. Comfortably
 * inside the 30s ceiling in vercel.json, with room for the request in flight.
 */
const TIME_BUDGET_MS = 22_000;

/** Rows per window when no explicit limit is given. */
const DEFAULT_WINDOW = 40;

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

interface StaticRenditionFile {
  name?: string;
  resolution?: string;
  filesize?: string | number;
  status?: string;
}

/**
 * The asset's existing audio rendition, if any. Mux reports these under
 * `static_renditions.files`; the audio one is named `audio.m4a`.
 */
async function findAudioRendition(assetId: string): Promise<StaticRenditionFile | null> {
  const json = await muxFetch(`/assets/${assetId}`);
  const files: StaticRenditionFile[] = json?.data?.static_renditions?.files ?? [];
  return files.find((f) => f.name === "audio.m4a" || f.resolution === AUDIO_RESOLUTION) ?? null;
}

async function createAudioRendition(assetId: string): Promise<void> {
  await muxFetch(`/assets/${assetId}/static-renditions`, {
    method: "POST",
    body: JSON.stringify({ resolution: AUDIO_RESOLUTION }),
  });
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
  const includePremium = url.searchParams.get("includePremium") === "true";
  const limitParam = Number(url.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : DEFAULT_WINDOW;
  const offsetParam = Number(url.searchParams.get("offset"));
  const offset = Number.isFinite(offsetParam) && offsetParam > 0 ? offsetParam : 0;

  try {
    let query = supabase.from("content").select("id, title, premium, playback_id, audio_bytes").order("created_at", { ascending: false });

    if (contentId) {
      query = query.eq("id", Number(contentId));
    } else {
      /* The public feed's candidates: everything a listener may already stream
         for free. `published`/`hidden` mirror the app's own content filter. */
      query = query.eq("published", true).eq("hidden", false);
      if (!includePremium) query = query.eq("premium", false);
      /* A window, not just a cap — `range` is inclusive at both ends, so this
         is what lets a later call resume instead of re-reading the newest rows. */
      query = query.range(offset, offset + limit - 1);
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as Row[];
    const results: Array<Record<string, unknown>> = [];
    const startedAt = Date.now();
    let created = 0;
    let alreadyHad = 0;
    let failed = 0;
    let storedSizes = 0;
    let ranOutOfTime = false;

    for (const row of rows) {
      /* Leave the window cleanly rather than being killed mid-request: whatever
         has been done so far is still reported, and nextOffset resumes here. */
      if (Date.now() - startedAt > TIME_BUDGET_MS) {
        ranOutOfTime = true;
        break;
      }

      const log: Record<string, unknown> = { id: row.id, title: row.title };

      try {
        if (!row.playback_id) throw new Error("row has no playback_id");

        const assetId = await getAssetId(row.playback_id);
        const existing = await findAudioRendition(assetId);

        if (existing) {
          log.skipped = "audio.m4a already present";
          log.status = existing.status;
          log.filesize = existing.filesize;
          alreadyHad++;

          /* Mux sends filesize as a string, and only once encoding is done.
             Store it when it is both real and different from what the row
             already holds, so repeat runs stay cheap and idempotent. */
          const bytes = Number(existing.filesize);
          if (existing.status === "ready" && Number.isFinite(bytes) && bytes > 0 && row.audio_bytes !== bytes) {
            if (!dryRun) {
              const { error: updateError } = await supabase.from("content").update({ audio_bytes: bytes }).eq("id", row.id);
              if (updateError) throw updateError;
            }
            log.storedBytes = bytes;
            storedSizes++;
          }
        } else if (dryRun) {
          log.wouldCreate = true;
          created++;
        } else {
          await createAudioRendition(assetId);
          log.created = true;
          /* Mux encodes asynchronously; the file appears a little later. */
          log.status = "preparing";
          created++;
        }
      } catch (e) {
        log.error = e instanceof Error ? e.message : "Unknown error";
        failed++;
      }

      results.push(log);
    }

    /* More to do when this window was cut short, or when it came back full and
       there may be another window behind it. Null means the catalog is done. */
    const hasMore = contentId ? false : ranOutOfTime || rows.length === limit;
    const nextOffset = hasMore ? offset + results.length : null;

    return Response.json({
      processed: results.length,
      created,
      alreadyHad,
      failed,
      storedSizes,
      dryRun,
      includePremium,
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
