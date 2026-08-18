// Server-authoritative membership. RevenueCat POSTs subscription lifecycle events
// here; we verify the shared secret, decide whether the user is entitled, and write
// profiles.is_member server-side. Deploy with verify_jwt=false (RevenueCat sends its
// own Authorization header, not a Supabase JWT).
//
// Two rules govern the decision, both learned the hard way in August 2026 when ~42
// paying customers ended up locked out. They live in ./decide.ts and are unit-tested
// in ./decide.test.ts:
//
//   1. TRUST THE EVENT BODY. RevenueCat already tells us the entitlements and the
//      expiry in the payload. Re-asking the API introduces a race: on a fresh
//      purchase the lookup can run before the purchase has propagated, come back
//      "not entitled", and write false over a perfectly good membership. The API is
//      now only consulted for expiries and unrecognised events.
//
//   2. A PURCHASE EVENT MUST NEVER REVOKE. "This user just bought something" can
//      only ever result in is_member = true or in no write at all — never false.
//
// Every invocation is recorded in public.membership_events, including no-ops and
// including how many rows the UPDATE actually changed. Without that, a write that
// silently affects zero rows looks identical to a successful one — which is exactly
// why the August incident went unnoticed for two weeks.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";
<<<<<<< HEAD
import { ENTITLEMENT, planFor } from "./decide.ts";

const RC_BASE = "https://api.revenuecat.com/v1";
=======
// Shared with rc-resync-members so the webhook and the sync agree on "active".
import { hasActiveEntitlement } from "../_shared/revenuecat.ts";
>>>>>>> 244187c6ab9a017ab0ba2d49583458ad6bbff760

/** Constant-time string comparison to avoid timing side-channels on the secret. */
function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

<<<<<<< HEAD
const inFuture = (ms: number | null) => ms != null && ms > Date.now();

/** Authoritative lookup, used for expiries and unrecognised event types. */
async function hasActiveEntitlement(appUserId: string, apiKey: string): Promise<boolean> {
  const r = await fetch(`${RC_BASE}/subscribers/${encodeURIComponent(appUserId)}`, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
  });
  if (!r.ok) throw new Error(`RevenueCat ${r.status}: ${await r.text()}`);
  const json = await r.json();
  // The v1 /subscribers endpoint returns `entitlements` as a FLAT map of
  // entitlement_id -> { expires_date, product_identifier, ... } — there is no
  // `.active` sub-object (that shape is the client SDK / v2 API). An entitlement
  // is active when it has no expiry (lifetime) or its expiry is in the future.
  const ent = (json?.subscriber?.entitlements ?? {})[ENTITLEMENT];
  const at = (d: string | null | undefined) => (d == null ? null : Date.parse(d));
  return !!ent && (ent.expires_date == null ||
    inFuture(at(ent.expires_date)) || inFuture(at(ent.grace_period_expires_date)));
}

/** Best-effort audit row. Never let logging failure break the webhook. */
async function record(entry: {
  user_id: string;
  event_type: string | null;
  event_id: string | null;
  is_member: boolean;
  source: "payload" | "api" | "skipped";
  reason: string;
  rows_updated: number;
  payload: unknown;
}) {
  try {
    // membership_events is newer than the checked-in database.types.ts, so the
    // typed client doesn't know it yet. Run `pnpm types` after applying
    // 20260818090000_membership_events.sql and this cast can go away.
    const untyped = supabaseAdmin as unknown as {
      from: (table: string) => { insert: (values: unknown) => Promise<{ error: unknown }> };
    };
    const { error } = await untyped.from("membership_events").insert(entry);
    if (error) console.error("[membership_events] insert failed:", error);
  } catch (e) {
    console.error("[membership_events] insert failed:", e);
  }
}

=======
>>>>>>> 244187c6ab9a017ab0ba2d49583458ad6bbff760
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  try {
    const secret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET");
    if (!secret) return res.error(new Error("Missing REVENUECAT_WEBHOOK_SECRET"), 500);
    if (!timingSafeEqual(req.headers.get("Authorization") ?? "", secret)) {
      return res.error(new Error("Unauthorized"), 401);
    }

    const apiKey = Deno.env.get("REVENUECAT_API_KEY");
    if (!apiKey) return res.error(new Error("Missing REVENUECAT_API_KEY"), 500);

    const body = await req.json().catch(() => ({}));
<<<<<<< HEAD
    const event = (body?.event ?? {}) as Record<string, unknown>;
    const type = (event.type as string | undefined) ?? null;
    const eventId = (event.id as string | undefined) ?? null;

    // RevenueCat appUserID == Supabase user id for authenticated purchases. Anonymous
    // ids (e.g. the web pricing preview) won't match a profile → harmless no-op.
    const appUserId = (event.app_user_id ?? event.original_app_user_id) as string | undefined;
=======
    const event = body?.event ?? {};

    const appUserId: string | undefined = event.app_user_id ?? event.original_app_user_id;
>>>>>>> 244187c6ab9a017ab0ba2d49583458ad6bbff760
    if (!appUserId) return new Response("ignored: no app_user_id", { status: 200 });

    // ── Decide ────────────────────────────────────────────────────────────────
    const plan = planFor(event);

    if (plan.action === "skip") {
      await record({
        user_id: appUserId, event_type: type, event_id: eventId,
        is_member: false, source: "skipped", reason: plan.reason,
        rows_updated: 0, payload: body,
      });
      return new Response(
        JSON.stringify({ ok: true, app_user_id: appUserId, event: type, action: "skipped" }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }

    const isMember = plan.action === "write"
      ? plan.isMember
      : await hasActiveEntitlement(appUserId, apiKey);
    const source: "payload" | "api" = plan.action === "write" ? plan.source : "api";

    // ── Write ─────────────────────────────────────────────────────────────────
    // .select() so we learn how many rows actually changed. An UPDATE matching zero
    // rows is not an error in Postgres, so without this a write that goes nowhere
    // is indistinguishable from one that worked.
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .update({ is_member: isMember })
      .eq("id", appUserId)
      .select("id");
    if (error) throw error;

    const rowsUpdated = data?.length ?? 0;
    if (rowsUpdated === 0) {
      console.warn(`[revenuecat-webhook] no profile matched app_user_id=${appUserId} (event ${type})`);
    }

    await record({
      user_id: appUserId, event_type: type, event_id: eventId,
      is_member: isMember, source, reason: plan.reason,
      rows_updated: rowsUpdated, payload: body,
    });

    return new Response(
      JSON.stringify({
        ok: true,
        app_user_id: appUserId,
        is_member: isMember,
        event: type,
        source,
        rows_updated: rowsUpdated,
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  } catch (e) {
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});
