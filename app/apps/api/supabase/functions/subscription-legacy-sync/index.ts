import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";

// Frisbii (formerly Reepay) private API key. The previously hardcoded key was removed —
// set FRISBII_API_KEY (or the legacy REEPAY_API_KEY) via `supabase secrets set`.
const FRISBII_API_KEY = Deno.env.get("FRISBII_API_KEY") ?? Deno.env.get("REEPAY_API_KEY");
const FRISBII_BASE_URL = "https://api.frisbii.com/v1";

async function fetchFrisbii(endpoint: string) {
  const authHeader = `Basic ${btoa(`${FRISBII_API_KEY}:`)}`;

  const response = await fetch(`${FRISBII_BASE_URL}${endpoint}`, {
    method: "GET",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json",
      "Authorization": authHeader,
    },
  });

  return response.json();
}

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    if (!FRISBII_API_KEY) {
      return res.error(new Error("Missing FRISBII_API_KEY"), 500);
    }

    const { data: users, error: queryError } = await supabaseAdmin
      .from("legacy_subscriptions")
      .select(`*`)
      .eq("state", "active")
      .lt("next_period_start_date", new Date().toISOString());

    if (queryError) {
      console.error("Query error:", queryError);
      return res.error(new Error(queryError.message));
    }

    console.log(users);

    if (!users) {
      return res.success(JSON.stringify({
        success: false,
        message: "No legacy member found",
      }));
    }
    

    for (const user of users) {


      if (user.payment_id === "0") {
        continue;
      }
      
      // Fetch subscription details from Reepay
      const subscriptionData = await fetchFrisbii(`/subscription/${user.subscription_id}`);

      if (subscriptionData.error) {
        console.error(`Error fetching subscription for user ${user.user_id}:`, subscriptionData.error);
        continue;
      }

      // Fetch plan details from Frisbii
      // const planData = await fetchFrisbii(`/plan/${subscriptionData.plan}/current`);

      console.log('[index]', subscriptionData);

      console.log('[index]:', JSON.stringify(subscriptionData, null, 2));

      // Update legacy_subscriptions row with Reepay data
      const { error: updateError } = await supabaseAdmin
        .from("legacy_subscriptions")
        .update({
          state: subscriptionData.state,
          start_date: subscriptionData.start_date,
          first_period_start_date: subscriptionData.first_period_start,
          next_period_start_date: subscriptionData.next_period_start,
          renewals: subscriptionData.renewal_count ?? 0,
          renewing: subscriptionData.renewing,
          // amount: planData?.amount ? planData.amount / 100 : 0,
        })
        .eq("user_id", user.user_id);

      if (updateError) {
        console.error(`Update error for user ${user.user_id}:`, updateError);
        continue;
      }
    }

    return res.success(JSON.stringify({
      success: true,
      count: users.length,
      message: "Legacy subscriptions synced",
    }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error syncing legacy subscriptions:", error);
    return res.error(new Error(message));
  }
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54521/functions/v1/subscription-legacy-sync' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
