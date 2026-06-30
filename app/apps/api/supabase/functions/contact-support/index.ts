import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2.57.4";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { Resend } from 'npm:resend@^6.7.0';
import { res } from "../_utils/res.ts";
import { Database } from "../_types/database.types.ts";

// Create a client with the user's token to verify the user
// Use production URL since the JWT is issued by production Supabase
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseServiceRole || !supabaseUrl) {
  throw new Error("SUPABASE_EDGE_KEY not configured");
}

const FROM_EMAIL = "PL Showet <noreply@plshowet.dk>";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const resend = new Resend(RESEND_API_KEY);

type SupportType = "general" | "technical";

interface ContactSupportRequest {
  message: string;
  type: SupportType;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return res.success(null, 204);
  }

  try {
    if (req.method !== "POST") {
      return res.error(new Error("Metode ikke tilladt"), 405);
    }

    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return res.error(new Error("Mangler autorisering"), 401);
    }
    
    const supabaseClient = createClient<Database>(supabaseUrl, supabaseServiceRole, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    // Get the authenticated user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError || !user) {
      console.error("Auth error:", authError);
      return res.error(new Error("Ikke autoriseret"), 401);
    }

    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single()
      .throwOnError();

    // Parse request body
    const body: ContactSupportRequest = await req.json();
    const { message, type } = body;

    if (!message || !message.trim()) {
      return res.error(new Error("Besked har intet indhold"), 400);
    }

    if (!type || !["general", "technical"].includes(type)) {
      return res.error(new Error("Ukendt fejl"), 400);
    }

    // Rate limiting: Check if user has 3+ tickets in the last 24 hours
    const { count, error: countError } = await supabaseAdmin
      .from("support")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (countError) {
      console.error("Error checking rate limit:", countError);
      return res.error(new Error("Der opstod en fejl"), 500);
    }

    if (count !== null && count >= 3) {
      return res.error(new Error("Du har vist sendt lige for mange beskeder på det seneste. Prøv igen senere."), 429);
    }

    // Insert the support ticket
    const { error: insertError } = await supabaseAdmin
      .from("support")
      .insert({
        user_id: user.id,
        message: message.trim(),
        type,
      })
      .select("id")
      .single();

    if (insertError) {
      console.error("Error inserting support ticket:", insertError);
      return res.error(new Error("Kunne ikke oprette sag"), 500);
    }

    const response = await resend.emails.send({
      from: FROM_EMAIL,
      to: type === "technical" ? "morten@plshowet.dk" : "daniel@plshowet.dk",
      subject: `Ny supportsag fra ${profile.full_name}`,
      html: `
        <p>${message.replace(/\n/g, "<br />")}</p>
      `,
      replyTo: `${profile.full_name} <${user.email}>`,
    });
  
    if (response.error) {
      return res.error("Kunne ikke sende besked");
    }

    return res.success("Besked sendt");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in contact-support:", error);
    return res.error(new Error(message));
  }
});
