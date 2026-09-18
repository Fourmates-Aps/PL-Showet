import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Adds a Mux SIGNED playback id to premium content that doesn't have one yet
 * (audio for `premium`, video for `premium || video_premium`) and stores it on the
 * content row. No re-encode — Mux adds a signed playback id to the existing asset.
 *
 * Query params:
 *   ?contentId=<id>  process a single episode (else the whole premium catalog)
 *
 * Revoking lives in /api/mux-revoke, not here. It used to be a `?revoke=true` flag
 * on this route, but the deletion sat inside the "this row still needs a signed id"
 * branch — so once every premium row had one (they all do now), the flag silently
 * did nothing while still reporting success. Revoking also has to write
 * `public_revoked_at` so the clients know the public url is gone, which this route
 * never did.
 *
 * POST only. Clerk-authenticated. Uses the Mux API + the Supabase service role.
 */

type Row = {
  id: number;
  premium: boolean;
  video_premium: boolean;
  playback_id: string;
  video_playback_id: string | null;
  signed_playback_id: string | null;
  video_signed_playback_id: string | null;
};

const MUX_BASE = "https://api.mux.com/video/v1";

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

/**
 * The asset's signed playback id, reusing the one Mux already issued.
 *
 * /api/mux-upload creates every asset with `playback_policy: ["public",
 * "signed"]`, so a signed id almost always exists already — it was simply never
 * copied onto the content row. Minting another would leave the asset with two
 * signed ids and store one that doesn't match what the Mux dashboard shows,
 * which makes every later trace harder to follow. Creating is the fallback for
 * assets predating that setting.
 */
async function ensureSignedId(assetId: string): Promise<{ id: string; reused: boolean }> {
  const asset = await muxFetch(`/assets/${assetId}`);
  const ids: Array<{ id?: string; policy?: string }> = asset?.data?.playback_ids ?? [];
  const existing = ids.find((p) => p.policy === "signed" && !!p.id);
  if (existing?.id) return { id: existing.id, reused: true };

  const json = await muxFetch(`/assets/${assetId}/playback-ids`, {
    method: "POST",
    body: JSON.stringify({ policy: "signed" }),
  });
  const id = json?.data?.id;
  if (!id) throw new Error(`no signed id returned for asset ${assetId}`);
  return { id, reused: false };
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

  try {
    let query = supabase
      .from("content")
      .select("id, premium, video_premium, playback_id, video_playback_id, signed_playback_id, video_signed_playback_id");

    query = contentId ? query.eq("id", Number(contentId)) : query.or("premium.eq.true,video_premium.eq.true");

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as Row[];
    const results: Array<Record<string, unknown>> = [];

    for (const row of rows) {
      const patch: Partial<Row> = {};
      const log: Record<string, unknown> = { id: row.id };

      try {
        // Audio track: signed only when the whole episode is premium.
        if (row.premium && !row.signed_playback_id) {
          const assetId = await getAssetId(row.playback_id);
          const signed = await ensureSignedId(assetId);
          patch.signed_playback_id = signed.id;
          log.audioSigned = signed.id;
          log.audioSignedReused = signed.reused;
        }

        // Video track: signed when premium OR video_premium.
        if ((row.premium || row.video_premium) && row.video_playback_id && !row.video_signed_playback_id) {
          const assetId = await getAssetId(row.video_playback_id);
          const signed = await ensureSignedId(assetId);
          patch.video_signed_playback_id = signed.id;
          log.videoSigned = signed.id;
          log.videoSignedReused = signed.reused;
        }

        if (Object.keys(patch).length > 0) {
          const { error: updateError } = await supabase.from("content").update(patch).eq("id", row.id);
          if (updateError) throw updateError;
          log.updated = true;
        } else {
          log.skipped = "already signed / not premium";
        }
      } catch (e) {
        log.error = e instanceof Error ? e.message : "Unknown error";
      }

      results.push(log);
    }

    return Response.json({
      processed: results.length,
      results,
    });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 },
    );
  }
}
