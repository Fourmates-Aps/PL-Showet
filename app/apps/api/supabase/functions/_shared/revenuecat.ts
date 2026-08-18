export const ENTITLEMENT = "pl_klubben";
const RC_BASE = "https://api.revenuecat.com/v1";

async function rcFetch(path: string, apiKey: string, attempt = 0): Promise<Response> {
  const r = await fetch(`${RC_BASE}${path}`, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
  });
  if ((r.status === 429 || r.status >= 500) && attempt < 5) {
    const retryAfter = Number(r.headers.get("Retry-After"));
    const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : Math.min(2 ** attempt * 500, 8000);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    return rcFetch(path, apiKey, attempt + 1);
  }
  return r;
}


export async function hasActiveEntitlement(appUserId: string, apiKey: string): Promise<boolean> {
  const r = await rcFetch(`/subscribers/${encodeURIComponent(appUserId)}`, apiKey);
  if (!r.ok) throw new Error(`RevenueCat ${r.status}: ${await r.text()}`);
  const json = await r.json();
  const ent = (json?.subscriber?.entitlements ?? {})[ENTITLEMENT];
  const now = Date.now();
  const inFuture = (d: string | null | undefined) => d != null && Date.parse(d) > now;
  return !!ent && (ent.expires_date == null || inFuture(ent.expires_date) || inFuture(ent.grace_period_expires_date));
}
