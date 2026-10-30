// Mints a Frisbii-hosted "change payment method" session for a legacy (Frisbii)
// member's EXISTING subscription, and returns its URL — the Frisbii equivalent of
// the RevenueCat customer portal used for Web Billing members. The user is sent to
// the URL, enters a new card, and it becomes the subscription's payment method.
//
// This replaces the old behaviour where "Opdater betalingsmetode" re-ran the signup
// checkout (which would start a fresh subscription instead of updating the card).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2.57.4";
import { res } from "../_utils/res.ts";
import { Database } from "../_types/database.types.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
// Frisbii (formerly Reepay) private key — new name first, legacy fallback.
const frisbiiPrivateKey = Deno.env.get("FRISBII_API_KEY") ?? Deno.env.get("REEPAY_API_KEY");
// Where Frisbii returns the browser after the hosted card page.
const returnUrl = Deno.env.get("FRISBII_RETURN_URL") ?? "https://www.plshowet.dk/settings/subscription";

// Subscription sessions are created on the Checkout host, not the core API host.
const CHECKOUT_BASE = "https://checkout-api.frisbii.com/v1";

if (!supabaseUrl || !supabaseServiceRole) throw new Error("Missing Supabase configuration");
if (!frisbiiPrivateKey) throw new Error("Missing FRISBII_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return res.success(null, 204);
  try {
    if (req.method !== "POST") return res.error(new Error("Metode ikke tilladt"), 405);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return res.error(new Error("Mangler autorisering"), 401);

    const supabaseClient = createClient<Database>(supabaseUrl, supabaseServiceRole, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();
    if (authError || !user) return res.error(new Error("Ikke autoriseret"), 401);

    const { data: subscription, error: dbError } = await supabaseClient
      .from("legacy_subscriptions")
      .select("subscription_id")
      .eq("user_id", user.id)
      .single();
    if (dbError || !subscription) return res.error(new Error("Abonnement ikke fundet"), 404);

    // Create a "subscription session" — sets/changes the payment method on the
    // existing subscription handle. Returns a hosted URL to send the user to.
    const sessionRes = await fetch(`${CHECKOUT_BASE}/session/subscription`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${btoa(`${frisbiiPrivateKey}:`)}`,
      },
      body: JSON.stringify({
        subscription: subscription.subscription_id,
        accept_url: `${returnUrl}?card=updated`,
        cancel_url: `${returnUrl}?card=cancelled`,
      }),
    });

    const json = await sessionRes.json().catch(() => ({}));
    if (!sessionRes.ok || json.error || !json.url) {
      console.error("[legacy-update-card] Frisbii session error:", json);
      return res.error(new Error(json.error ?? "Frisbii fejl"), 502);
    }

    return new Response(JSON.stringify({ url: json.url }), {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "content-type": "application/json",
      },
    });
  } catch (e) {
    console.error("[legacy-update-card]", e);
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});
