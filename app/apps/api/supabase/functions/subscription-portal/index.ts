// Mints a short-lived RevenueCat customer-portal URL for the authenticated user so
// they can change or cancel their Web Billing subscription. The client SDK's
// customerInfo.managementURL is null for Web Billing unless a portal is configured;
// this uses the v2 REST API (authenticated_management_url) instead, which always works
// for Web Billing. The caller's Supabase JWT is verified to resolve the user; their
// RevenueCat app_user_id is the Supabase user id.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const RC_BASE = "https://api.revenuecat.com/v2";

type RcSubscription = { id: string; status?: string; store?: string; gives_access?: boolean };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: CORS });

  try {
    const secret = Deno.env.get("REVENUECAT_API_V2_KEY");
    const projectId = Deno.env.get("REVENUECAT_PROJECT_ID");
    if (!secret || !projectId) return res.error(new Error("Missing RevenueCat configuration"), 500);

    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
    if (userErr || !userData.user) return res.error(new Error("Unauthorized"), 401);

    const appUserId = userData.user.id;
    const rcHeaders = { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" };

    // 1. Find the customer's subscriptions.
    const subsRes = await fetch(
      `${RC_BASE}/projects/${projectId}/customers/${encodeURIComponent(appUserId)}/subscriptions`,
      { headers: rcHeaders },
    );
    if (subsRes.status === 404) return new Response(JSON.stringify({ url: null }), { status: 200, headers: { ...CORS, "content-type": "application/json" } });
    if (!subsRes.ok) return res.error(new Error(`RevenueCat subscriptions lookup failed (${subsRes.status})`), 502);

    const subsJson = (await subsRes.json()) as { items?: RcSubscription[] };
    const items = subsJson.items ?? [];

    // Prefer the subscription currently granting access (Web Billing / Stripe).
    const sub =
      items.find((s) => s.gives_access) ?? items.find((s) => s.status === "active" || s.status === "trialing") ?? items[0];

    if (!sub?.id) return new Response(JSON.stringify({ url: null }), { status: 200, headers: { ...CORS, "content-type": "application/json" } });

    // 2. Mint a single-use, authenticated customer-portal URL for that subscription.
    const urlRes = await fetch(
      `${RC_BASE}/projects/${projectId}/subscriptions/${sub.id}/authenticated_management_url`,
      { headers: rcHeaders },
    );
    if (!urlRes.ok) return new Response(JSON.stringify({ url: null }), { status: 200, headers: { ...CORS, "content-type": "application/json" } });

    const urlJson = (await urlRes.json()) as { management_url?: string };
    return new Response(JSON.stringify({ url: urlJson.management_url ?? null }), {
      status: 200,
      headers: { ...CORS, "content-type": "application/json" },
    });
  } catch (e) {
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});
