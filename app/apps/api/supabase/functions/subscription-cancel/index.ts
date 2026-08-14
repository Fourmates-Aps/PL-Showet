// Cancels the authenticated user's RevenueCat Web Billing (RC Billing) subscription
// via the v2 REST API — auto-renew is turned off and the member keeps access until
// the current period expires. Store subscriptions (App Store / Google Play) and
// promotional grants cannot be cancelled through the API, so those return a `reason`
// the app uses to route the user to the right place. Mirrors the auth + subscription
// resolution used by `subscription-portal`.
//
// NOTE: the cancel action requires the API key permission
// `customer_information:subscriptions:read_write`. A read-only v2 key can list
// subscriptions and mint the portal URL but will get 403 here — the failure is
// surfaced (status + body) in the response and logs so it can be diagnosed.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const RC_BASE = "https://api.revenuecat.com/v2";

// Stores whose subscriptions RevenueCat can cancel via the v2 API.
const WEB_STORES = ["rc_billing", "stripe"];
// Stores whose subscriptions the user must cancel in the store itself.
const APP_STORES = ["app_store", "play_store", "amazon", "mac_app_store"];

type RcSubscription = { id: string; status?: string; store?: string; gives_access?: boolean; auto_renewal_status?: string };

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { ...CORS, "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: CORS });

  try {
    const secret = Deno.env.get("REVENUECAT_API_V2_KEY");
    const projectId = Deno.env.get("REVENUECAT_PROJECT_ID");
    if (!secret || !projectId) {
      console.error("[subscription-cancel] Missing RevenueCat configuration", {
        hasKey: !!secret,
        hasProjectId: !!projectId,
      });
      return json({ status: "error", reason: "config" }, 500);
    }

    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
    if (userErr || !userData.user) return json({ status: "error", reason: "unauthorized" }, 401);

    const appUserId = userData.user.id;
    const rcHeaders = { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" };

    // 1. Find the customer's subscriptions.
    const subsRes = await fetch(
      `${RC_BASE}/projects/${projectId}/customers/${encodeURIComponent(appUserId)}/subscriptions`,
      { headers: rcHeaders },
    );
    if (!subsRes.ok && subsRes.status !== 404) {
      const body = await subsRes.text().catch(() => "");
      console.error("[subscription-cancel] subscriptions lookup failed", { appUserId, status: subsRes.status, body });
      return json({ status: "error", reason: "lookup_failed", rc_status: subsRes.status, detail: body.slice(0, 500) }, 502);
    }

    const subsJson = subsRes.ok ? ((await subsRes.json().catch(() => ({}))) as { items?: RcSubscription[] }) : {};
    const items = subsJson.items ?? [];

    // The subscription currently granting access (prefer active/trialing).
    const sub =
      items.find((s) => s.gives_access) ?? items.find((s) => s.status === "active" || s.status === "trialing") ?? items[0];

    if (!sub?.id) return json({ status: "not_supported", reason: "none" });

    const store = sub.store;
    if (store === "promotional") return json({ status: "not_supported", reason: "promotional" });
    if (store && APP_STORES.includes(store)) return json({ status: "not_supported", reason: "store", store });
    if (!store || !WEB_STORES.includes(store)) return json({ status: "not_supported", reason: "unsupported", store });

    // Already set to not renew (e.g. a prior cancel succeeded) — treat as done so a
    // repeat tap doesn't error the user out.
    if (sub.auto_renewal_status === "will_not_renew" || sub.status === "cancelled" || sub.status === "expired") {
      return json({ status: "cancelled", reason: "already_cancelled" });
    }

    // 2. Cancel the Web Billing subscription (access continues until period end).
    const cancelRes = await fetch(`${RC_BASE}/projects/${projectId}/subscriptions/${sub.id}/actions/cancel`, {
      method: "POST",
      headers: rcHeaders,
    });

    if (!cancelRes.ok) {
      const body = await cancelRes.text().catch(() => "");
      console.error("[subscription-cancel] RC cancel failed", {
        appUserId,
        subscriptionId: sub.id,
        store,
        status: cancelRes.status,
        body,
        // 403 here almost always means the v2 API key is missing the
        // `customer_information:subscriptions:read_write` permission.
        hint: cancelRes.status === 403 ? "v2 API key likely missing customer_information:subscriptions:read_write" : undefined,
      });
      return json({ status: "error", reason: "cancel_failed", rc_status: cancelRes.status, detail: body.slice(0, 500) }, 502);
    }

    return json({ status: "cancelled", reason: "cancelled" });
  } catch (e) {
    console.error("[subscription-cancel] unhandled error", { message: e instanceof Error ? e.message : String(e) });
    return json({ status: "error", reason: "unexpected" }, 500);
  }
});
