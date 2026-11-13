// Server-side RevenueCat **API v2** access for the admin user detail: read a member's
// pl_klubben entitlement, and grant/revoke a comp (promotional entitlement).
// Needs REVENUECAT_API_KEY (v2 secret key, sk_...) + REVENUECAT_PROJECT_ID in the env.
//
// v2 notes that shape this file:
//  - Base is /v2/projects/{project_id}/…; the entitlement is referenced by its object
//    id (entl…), resolved from its lookup_key ('pl_klubben'), not by the string.
//  - Grants take an absolute `expires_at` (ms epoch), not a duration enum — we convert.
const ENTITLEMENT_LOOKUP = 'pl_klubben';
const RC_BASE = 'https://api.revenuecat.com/v2';

export interface RevenueCatStatus {
  /** Whether we could reach RevenueCat at all (false when the key/project isn't configured). */
  available: boolean;
  active: boolean;
  expiresDate: string | null;
  /** v2 active-entitlements read doesn't expose these; kept for the detail UI's shape. */
  unsubscribeDetectedAt: string | null;
  productId: string | null;
  store: string | null;
}

const NA: RevenueCatStatus = {
  available: false,
  active: false,
  expiresDate: null,
  unsubscribeDetectedAt: null,
  productId: null,
  store: null,
};

const key = () => process.env.REVENUECAT_API_KEY;
const projectId = () => process.env.REVENUECAT_PROJECT_ID;

/** Fetch against /v2/projects/{project_id}{path}. Returns null when unconfigured. */
async function rc(path: string, init?: RequestInit): Promise<Response | null> {
  const k = key();
  const p = projectId();
  if (!k || !p) return null;
  return fetch(`${RC_BASE}/projects/${p}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${k}`,
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
}

// Resolve + cache the pl_klubben entitlement's object id (entl…). Only caches on success.
let cachedEntitlementId: string | null = null;
async function entitlementId(): Promise<string | null> {
  if (cachedEntitlementId) return cachedEntitlementId;
  const r = await rc('/entitlements?limit=100');
  if (!r || !r.ok) return null;
  const json = await r.json().catch(() => null);
  const match = (json?.items ?? []).find((e: { lookup_key?: string }) => e.lookup_key === ENTITLEMENT_LOOKUP);
  cachedEntitlementId = match?.id ?? null;
  return cachedEntitlementId;
}

/** The member's live pl_klubben status. Non-throwing: returns NA / available:true on error. */
export async function getRevenueCatStatus(appUserId: string): Promise<RevenueCatStatus> {
  if (!key() || !projectId()) return NA;
  try {
    const entId = await entitlementId();
    const r = await rc(`/customers/${encodeURIComponent(appUserId)}/active_entitlements?limit=100`);
    if (!r || !r.ok) return { ...NA, available: true };
    const json = await r.json().catch(() => null);
    const items: { entitlement_id?: string; expires_at?: number | null }[] = json?.items ?? [];
    // active_entitlements lists only currently-active entitlements → presence = active.
    const ent = entId ? items.find((e) => e.entitlement_id === entId) : undefined;
    if (!ent) return { ...NA, available: true };
    const expiresMs = ent.expires_at ?? null;
    return {
      available: true,
      active: true,
      expiresDate: expiresMs ? new Date(expiresMs).toISOString() : null,
      unsubscribeDetectedAt: null,
      productId: null,
      store: null,
    };
  } catch {
    return { ...NA, available: true };
  }
}

// ── Granting a comp (promotional entitlement) ───────────────────────────────
export const PROMO_DURATIONS = ['monthly', 'three_month', 'six_month', 'yearly', 'lifetime'] as const;
export type PromoDuration = (typeof PROMO_DURATIONS)[number];

// v2 has no duration enum; convert to an absolute expiry. "lifetime" ≈ +100y.
const DURATION_DAYS: Record<PromoDuration, number> = {
  monthly: 30,
  three_month: 90,
  six_month: 180,
  yearly: 365,
  lifetime: 365 * 100,
};

async function action(appUserId: string, name: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
  const entId = await entitlementId();
  if (!entId) return { ok: false, error: 'Kunne ikke finde pl_klubben i RevenueCat (tjek nøgle/projekt)' };
  const r = await rc(`/customers/${encodeURIComponent(appUserId)}/actions/${name}`, {
    method: 'POST',
    body: JSON.stringify({ entitlement_id: entId, ...(body as object) }),
  });
  if (!r) return { ok: false, error: 'REVENUECAT_API_KEY / REVENUECAT_PROJECT_ID not configured' };
  if (!r.ok) {
    const t = await r.text().catch(() => '');
    return { ok: false, error: `RevenueCat ${r.status}: ${t.slice(0, 200)}` };
  }
  return { ok: true };
}

/** Ensure the RC customer exists before granting — v2 grant_entitlement 404s on an
 *  unknown customer (e.g. a comp target who never opened the app). 201 (created) or
 *  409 (already exists) are both fine; other errors surface on the grant call. */
async function ensureCustomer(appUserId: string): Promise<void> {
  await rc('/customers', { method: 'POST', body: JSON.stringify({ id: appUserId }) }).catch(() => null);
}

/** Grant a promotional pl_klubben entitlement expiring after the given duration. */
export async function grantPromotional(appUserId: string, duration: PromoDuration) {
  await ensureCustomer(appUserId);
  const expires_at = Date.now() + DURATION_DAYS[duration] * 86_400_000;
  return action(appUserId, 'grant_entitlement', { expires_at });
}

/** Revoke all active promotional pl_klubben grants for the user. */
export function revokePromotional(appUserId: string) {
  return action(appUserId, 'revoke_granted_entitlement', {});
}
