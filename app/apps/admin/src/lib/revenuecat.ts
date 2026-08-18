// Server-side RevenueCat v1 read for the admin user detail. Mirrors the edge webhook's
// "active pl_klubben entitlement" logic so the admin sees the same truth the app enforces.
// Needs REVENUECAT_API_KEY (the v1 secret key) in the admin/Vercel env.
const ENTITLEMENT = 'pl_klubben';
const RC_BASE = 'https://api.revenuecat.com/v1';

export interface RevenueCatStatus {
  /** Whether we could reach RevenueCat at all (false when the key isn't configured). */
  available: boolean;
  active: boolean;
  expiresDate: string | null;
  /** null = will renew; a timestamp = user cancelled, access until expiresDate. */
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

const inFuture = (d: string | null | undefined) => d != null && Date.parse(d) > Date.now();

/** Fetch the user's pl_klubben entitlement status. Returns a non-throwing NA when the key
 *  is missing or RevenueCat errors, so the detail page still renders. */
export async function getRevenueCatStatus(appUserId: string): Promise<RevenueCatStatus> {
  const apiKey = process.env.REVENUECAT_API_KEY;
  if (!apiKey) return NA;

  try {
    const r = await fetch(`${RC_BASE}/subscribers/${encodeURIComponent(appUserId)}`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
    });
    if (!r.ok) return { ...NA, available: true };
    const json = await r.json();
    const sub = json?.subscriber ?? {};
    const ent = (sub.entitlements ?? {})[ENTITLEMENT];
    if (!ent) return { ...NA, available: true };

    const active = ent.expires_date == null || inFuture(ent.expires_date) || inFuture(ent.grace_period_expires_date);
    const productId: string | null = ent.product_identifier ?? null;
    const productSub = productId ? (sub.subscriptions ?? {})[productId] : null;

    return {
      available: true,
      active,
      expiresDate: ent.expires_date ?? null,
      unsubscribeDetectedAt: productSub?.unsubscribe_detected_at ?? null,
      productId,
      store: productSub?.store ?? null,
    };
  } catch {
    return { ...NA, available: true };
  }
}
