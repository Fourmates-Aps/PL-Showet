// Server-authoritative membership. RevenueCat POSTs subscription lifecycle events
// here; we verify the shared secret, re-fetch the authoritative entitlement from the
// RevenueCat API, and write profiles.is_member server-side. Deploy with verify_jwt=false
// (RevenueCat sends its own Authorization header, not a Supabase JWT).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";

const ENTITLEMENT = "pl_klubben";
const RC_BASE = "https://api.revenuecat.com/v1";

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
  const entitlements = json?.subscriber?.entitlements ?? {};
  const ent = entitlements[ENTITLEMENT];
  const now = Date.now();
  const inFuture = (d: string | null | undefined) => d != null && Date.parse(d) > now;
  // Active = lifetime (no expiry), not yet expired, or still within a grace period.
  return !!ent && (ent.expires_date == null || inFuture(ent.expires_date) || inFuture(ent.grace_period_expires_date));
}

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
    const event = body?.event ?? {};
    // RevenueCat appUserID == Supabase user id for authenticated purchases. Anonymous
    // ids (e.g. the web pricing preview) won't match a profile → harmless no-op.
    const appUserId: string | undefined = event.app_user_id ?? event.original_app_user_id;
    if (!appUserId) return new Response("ignored: no app_user_id", { status: 200 });

    const isMember = await hasActiveEntitlement(appUserId, apiKey);

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ is_member: isMember })
      .eq("id", appUserId);
    if (error) throw error;

    return new Response(
      JSON.stringify({ ok: true, app_user_id: appUserId, is_member: isMember, event: event.type }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  } catch (e) {
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});
