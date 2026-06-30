// Setup type definitions for built-in Supabase Runtime APIs
// import "jsr:@supabase/functions";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../../_shared/supabaseAdmin.ts";
import { res } from "../../_utils/res.ts";

type RevenueCatSubscriber = {
  request_date: string
  subscriber: {
    first_seen: string | null
    original_app_user_id: string
    management_url: string | null
    subscriptions: Record<string, unknown>
    entitlements: {
      all: Record<string, unknown>
      active: Record<string, unknown>
      verification: string
    }
    non_subscriptions?: Record<string, unknown>
    original_purchase_date?: string | null
    all_expiration_dates?: Record<string, string>
    latest_expiration_date?: string | null
    original_application_version?: string | null
  }
}

const REVENUECAT_BASE = "https://api.revenuecat.com/v1";

async function fetchRevenueCatCustomer(revenuecatUserId: string, apiKey: string): Promise<RevenueCatSubscriber> {
  const url = `${REVENUECAT_BASE}/subscribers/${encodeURIComponent(revenuecatUserId)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`RevenueCat error ${res.status}: ${text}`);
  }
  return (await res.json()) as RevenueCatSubscriber;
}

function toIsoStringOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function computeStatusFromEntitlements(entitlements: RevenueCatSubscriber["subscriber"]["entitlements"]): string {
  const hasActive = entitlements && entitlements.active && Object.keys(entitlements.active).length > 0;
  return hasActive ? "active" : "expired";
}

function detectStoreFromProductId(productId: string | null): string | null {
  if (!productId) return null;
  // Heuristic: map store by product identifier prefix/suffix if needed; default to app_store
  return "app_store";
}

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const env = {
      SUPABASE_URL: Deno.env.get("SUPABASE_URL"),
      SUPABASE_SERVICE_ROLE_KEY: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
      REVENUECAT_API_KEY: Deno.env.get("REVENUECAT_API_KEY"),
    };

    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return new Response("Missing Supabase configuration", { status: 500 });
    }
    if (!env.REVENUECAT_API_KEY) {
      return new Response("Missing REVENUECAT_API_KEY", { status: 500 });
    }

    console.log('[index]', req);
    
    const { user_id, revenuecat_user_id } = await req.json().catch(() => ({ user_id: undefined, revenuecat_user_id: undefined }));
    console.log('[index]', user_id, revenuecat_user_id);

    if (!user_id || !revenuecat_user_id) {
      return new Response("Missing user_id or revenuecat_user_id", { status: 400 });
    }

    const rc = await fetchRevenueCatCustomer(revenuecat_user_id, env.REVENUECAT_API_KEY);

    const created_at = toIsoStringOrNull(rc.subscriber.first_seen);
    const updated_at = toIsoStringOrNull(rc.request_date);
    const entitlements = rc.subscriber.entitlements;

    // Determine some optional convenience fields
    const status = computeStatusFromEntitlements(entitlements);
    const current_product_id = null; // not provided directly in entitlements; keep null for now
    const current_store = detectStoreFromProductId(current_product_id);

    const insertOrUpdate = {
      user_id,
      revenuecat_user_id,
      created_at,
      updated_at,
      first_seen: created_at,
      management_url: rc.subscriber.management_url ?? null,
      status,
      current_product_id,
      current_store,
      original_app_user_id: rc.subscriber.original_app_user_id ?? null,
      // Fields present in schema but not determinable from this API call remain null
      // auto_resume_date: null,
      // billing_issues_detected_at: null,
      // cancel_at_period_end: null,
      // current_period_end: null,
      // current_period_start: null,
      // grace_period_expires_date: null,
      // is_sandbox: null,
    } as const;

    // Upsert on user_id primary key
    await supabaseAdmin
      .from("subscriptions")
      .upsert(insertOrUpdate, { onConflict: "user_id" })
      .throwOnError();

    // Respond with minimal payload including entitlements info for clients if needed
    return new Response(
      JSON.stringify({ ok: true, created_at, updated_at, entitlements, status }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return res.error(new Error(message));
  }
});


/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54521/functions/v1/subscription/sync' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
