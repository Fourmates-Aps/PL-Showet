// Spotify Open Access (SOA) account-linking helpers.
//
// SOA gates premium podcast ("Forecast") audio to paying members: a user links
// their Spotify account to their PL Showet account, and their membership drives
// the Spotify entitlements. Enforcement happens on Spotify's backend, not our UI.
//
// This module is intentionally SAFE TO DEPLOY BEFORE Spotify allow-lists us:
// isConfigured() gates every call that needs the Client Secret / Partner ID, so
// the endpoints exist at stable URLs (needed for the partner request) and simply
// report "pending" until the credentials are set.
//
// Secrets live ONLY in edge-function env vars — never in the RN app / EXPO_PUBLIC_*.
//   SPOTIFY_CLIENT_ID        — OAuth client id (from the Spotify dashboard)
//   SPOTIFY_CLIENT_SECRET    — OAuth secret + JWS signing key (allow-list stage)
//   SPOTIFY_PARTNER_ID       — issued by Spotify after Open Access approval
//   SPOTIFY_REDIRECT_URI     — this project's spotify-link-callback URL
//   SPOTIFY_APP_RETURN_URL   — where the callback sends the browser back into the app
//   SPOTIFY_STATE_SECRET     — HMAC key for the signed OAuth `state`
//   SPOTIFY_PARTNER_USER_SALT— salt for the non-PII partner_user_id hash

export const SPOTIFY = {
  clientId: Deno.env.get("SPOTIFY_CLIENT_ID") ?? "",
  clientSecret: Deno.env.get("SPOTIFY_CLIENT_SECRET") ?? "",
  partnerId: Deno.env.get("SPOTIFY_PARTNER_ID") ?? "",
  redirectUri: Deno.env.get("SPOTIFY_REDIRECT_URI") ?? "https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/spotify-link-callback",
  appReturnUrl: Deno.env.get("SPOTIFY_APP_RETURN_URL") ?? "https://www.plshowet.dk/settings/spotify",
  stateSecret: Deno.env.get("SPOTIFY_STATE_SECRET") ?? "",
  partnerUserSalt: Deno.env.get("SPOTIFY_PARTNER_USER_SALT") ?? "",
  scope: "user-soa-link",
  authorizeBase: "https://accounts.spotify.com/authorize",
  tokenBase: "https://accounts.spotify.com/api/token",
  // SOA REST base — /register-user, /replace-entitlements etc. hang off this.
  soaBase: "https://open-access.spotify.com/v1",
};

/** The single entitlement tier: a member gets it, everyone else gets nothing.
 * (Add tiers here only when a real VIP plan is sold — see the Spotify SOA memo.) */
export const entitlementsForMember = (isMember: boolean): string[] => (isMember ? ["pl_premium"] : []);

/** The OAuth-start endpoint can run with just the Client ID; the callback needs
 * the secret + Partner ID to actually register the user with Spotify. */
export const canStartLink = () => !!(SPOTIFY.clientId && SPOTIFY.stateSecret);
export const canCompleteLink = () => canStartLink() && !!(SPOTIFY.clientSecret && SPOTIFY.partnerId && SPOTIFY.partnerUserSalt);

const enc = new TextEncoder();
const dec = new TextDecoder();

const b64urlEncode = (bytes: Uint8Array): string => {
  let s = btoa(String.fromCharCode(...bytes));
  return s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const b64urlDecode = (s: string): Uint8Array => {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};

const hmacSha256 = async (secret: string, data: string): Promise<Uint8Array> => {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
};

const timingSafeEqual = (a: Uint8Array, b: Uint8Array): boolean => {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a[i] ^ b[i];
  return out === 0;
};

/** SHA-256 hex (lowercase). */
export const sha256Hex = async (input: string): Promise<string> => {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

/** Non-PII, deterministic Spotify partner_user_id for a Supabase user (64 hex chars). */
export const partnerUserId = (userId: string): Promise<string> => sha256Hex(`${SPOTIFY.partnerUserSalt}:${userId}`);

/** Signed, short-lived OAuth `state` binding the flow to one Supabase user. */
export const signState = async (userId: string): Promise<string> => {
  const payload = { u: userId, n: crypto.randomUUID(), e: Date.now() + 10 * 60_000 };
  const body = b64urlEncode(enc.encode(JSON.stringify(payload)));
  const sig = b64urlEncode(await hmacSha256(SPOTIFY.stateSecret, body));
  return `${body}.${sig}`;
};

/** Returns the bound Supabase user id, or null if the state is invalid/expired/tampered. */
export const verifyState = async (token: string): Promise<string | null> => {
  try {
    const [body, sig] = token.split(".");
    if (!body || !sig) return null;
    const expected = await hmacSha256(SPOTIFY.stateSecret, body);
    if (!timingSafeEqual(b64urlDecode(sig), expected)) return null;
    const payload = JSON.parse(dec.decode(b64urlDecode(body))) as { u: string; e: number };
    if (!payload.u || typeof payload.e !== "number" || payload.e < Date.now()) return null;
    return payload.u;
  } catch {
    return null;
  }
};

/** Full Spotify authorize URL for the authorization-code flow (scope user-soa-link). */
export const authorizeUrl = (state: string): string => {
  const p = new URLSearchParams({
    client_id: SPOTIFY.clientId,
    response_type: "code",
    redirect_uri: SPOTIFY.redirectUri,
    scope: SPOTIFY.scope,
    state,
  });
  return `${SPOTIFY.authorizeBase}?${p.toString()}`;
};

/** Exchange the authorization code for an access token. Requires the Client Secret. */
export const exchangeCode = async (code: string): Promise<string | null> => {
  const basic = btoa(`${SPOTIFY.clientId}:${SPOTIFY.clientSecret}`);
  const r = await fetch(SPOTIFY.tokenBase, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: SPOTIFY.redirectUri }),
  });
  if (!r.ok) return null;
  const j = (await r.json().catch(() => ({}))) as { access_token?: string };
  return j.access_token ?? null;
};

/** HS256 JWS over `payload`, signed with the Client Secret (SOA request signing). */
export const signJws = async (payload: Record<string, unknown>): Promise<string> => {
  const header = b64urlEncode(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64urlEncode(enc.encode(JSON.stringify(payload)));
  const sig = b64urlEncode(await hmacSha256(SPOTIFY.clientSecret, `${header}.${body}`));
  return `${header}.${body}.${sig}`;
};

/**
 * Register (or re-register) the linked user with Spotify and set their initial
 * entitlements. Returns Spotify's completion_url to send the browser to, or null
 * on failure. Only call when canCompleteLink() is true.
 */
export const registerUser = async (puid: string, entitlements: string[], accessToken: string): Promise<string | null> => {
  const jws = await signJws({ partner_id: SPOTIFY.partnerId, partner_user_id: puid, entitlements });
  const r = await fetch(`${SPOTIFY.soaBase}/register-user`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ jws }),
  });
  if (!r.ok) return null;
  const j = (await r.json().catch(() => ({}))) as { completion_url?: string };
  return j.completion_url ?? null;
};
