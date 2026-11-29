// Returns the caller's private podcast feed URL, creating their key on first ask.
//
// The URL is a bearer credential — whoever holds it is treated as this member — so
// it is only ever handed to the authenticated owner. `verify_jwt` guards the
// gateway and the user is resolved again here; the key table itself is readable by
// nobody but the service role (see the member_feed_keys migration).
//
// POST { rotate?: boolean }
//   rotate: true issues a NEW key, which instantly invalidates the old URL. That is
//   the remedy when a member has shared their link or lost a device — there is no
//   way to un-share a URL, only to replace it.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** 32 random bytes, base64url — long enough that guessing is not a threat model. */
function newKey(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Same project as this function, so the feed never points at the wrong environment. */
function feedUrl(key: string): string {
  const base = Deno.env.get("SUPABASE_URL") ?? "";
  return `${base}/functions/v1/member-feed?key=${key}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return res.error(new Error("Method not allowed"), 405);

  try {
    const jwt = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(jwt);
    if (userError || !userData?.user) return res.error(new Error("Unauthorized"), 401);

    const userId = userData.user.id;
    const rotate = await req
      .json()
      .then((b) => !!b?.rotate)
      .catch(() => false);

    const { data: existing } = await supabaseAdmin.from("member_feed_keys").select("key").eq("user_id", userId).maybeSingle();

    /* Deliberately not gated on membership: the feed itself checks entitlement on
       every fetch and falls back to free episodes, so a member who lapses and comes
       back keeps the same URL rather than having to re-subscribe in their app. */
    if (existing?.key && !rotate) {
      return new Response(JSON.stringify({ url: feedUrl(existing.key) }), {
        status: 200,
        headers: { ...CORS, "content-type": "application/json" },
      });
    }

    const key = newKey();
    const { error: upsertError } = await supabaseAdmin.from("member_feed_keys").upsert(
      {
        user_id: userId,
        key,
        ...(existing ? { rotated_at: new Date().toISOString() } : {}),
      },
      { onConflict: "user_id" },
    );
    if (upsertError) throw upsertError;

    return new Response(JSON.stringify({ url: feedUrl(key), rotated: !!existing }), {
      status: 200,
      headers: { ...CORS, "content-type": "application/json" },
    });
  } catch (e) {
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});
