import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2.57.4";
import { res } from "../_utils/res.ts";
import { Database } from "../_types/database.types.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
// Frisbii (formerly Reepay) private API key. Prefer the new secret name, fall back to
// the legacy one so the rename can roll out without breaking this function.
const frisbiiPrivateKey = Deno.env.get("FRISBII_API_KEY") ?? Deno.env.get("REEPAY_API_KEY");

if (!supabaseUrl || !supabaseServiceRole) {
  throw new Error("Missing Supabase configuration");
}

if (!frisbiiPrivateKey) {
  throw new Error("Missing FRISBII_API_KEY");
}

const FRISBII_BASE = "https://api.frisbii.com/v1";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return res.success(null, 204);
  }

  try {
    if (req.method !== "POST") {
      return res.error(new Error("Metode ikke tilladt"), 405);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return res.error(new Error("Mangler autorisering"), 401);
    }

    const supabaseClient = createClient<Database>(supabaseUrl, supabaseServiceRole, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      return res.error(new Error("Ikke autoriseret"), 401);
    }

    const { data: subscription, error: dbError } = await supabaseClient
      .from("legacy_subscriptions")
      .select("subscription_id")
      .eq("user_id", user.id)
      .single();

    if (dbError || !subscription) {
      return res.error(new Error("Abonnement ikke fundet"), 404);
    }

    // Frisbii cancel: the subscription handle goes in the path. Cancelling with
    // notice_periods_after_current keeps the member's access until the current paid
    // period ends (no immediate cut-off, no refund).
    const frisbiiRes = await fetch(
      `${FRISBII_BASE}/subscription/${subscription.subscription_id}/cancel`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${btoa(`${frisbiiPrivateKey}:`)}`,
        },
        body: JSON.stringify({ notice_periods_after_current: true }),
      },
    );

    const json = await frisbiiRes.json();

    if (!frisbiiRes.ok || json.error) {
      console.error("Frisbii cancel error:", json);
      return res.error(new Error(json.error ?? "Frisbii fejl"), 502);
    }

    await supabaseAdmin
      .from("legacy_subscriptions")
      .update({ renewing: false })
      .eq("user_id", user.id)
      .throwOnError();

    return res.success("Abonnement opsagt");
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    console.error("Error in subscription/legacy/cancel:", e);
    return res.error(new Error(message));
  }
});
