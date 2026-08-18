// Pure membership-decision logic for the RevenueCat webhook.
//
// Deliberately free of Supabase/Deno-runtime imports so it can be unit-tested on
// its own (see decide.test.ts) — this is the part that decides whether a paying
// customer keeps their access, so it should be verifiable without a live database.

// ENTITLEMENT is owned by _shared/revenuecat.ts so every surface agrees
// on which entitlement means "member". Importing it costs decide.ts nothing: that
// module has no imports of its own, so this file stays unit-testable in isolation.
import { ENTITLEMENT } from "../_shared/revenuecat.ts";

/** Events that mean "access was granted or continues". These may only ever grant. */
export const GRANT_EVENTS = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "UNCANCELLATION",
  "NON_RENEWING_PURCHASE",
  "SUBSCRIPTION_EXTENDED",
  "PRODUCT_CHANGE",
  "TEMPORARY_ENTITLEMENT_GRANT",
  "INVOICE_ISSUANCE",
]);

/** Events that can mean access ended. Still verified against the API before revoking. */
export const REVOKE_EVENTS = new Set([
  "EXPIRATION",
  "SUBSCRIPTION_PAUSED",
]);

// CANCELLATION is deliberately in neither set: it means auto-renew was switched off,
// not that access stopped. The user keeps access until the period ends, at which
// point an EXPIRATION event arrives. Treating it as a revoke would cut people off
// early — while they are still paid up.

export type EventClass = "grant" | "revoke" | "neutral";

export function classify(type: string | null | undefined): EventClass {
  if (type != null && GRANT_EVENTS.has(type)) return "grant";
  if (type != null && REVOKE_EVENTS.has(type)) return "revoke";
  return "neutral";
}

/**
 * Decide entitlement from the event body alone. Returns null when the body carries
 * no entitlement information, in which case the caller falls back to the API.
 *
 * `entitlement_ids` is the current field; `entitlement_id` is the older singular
 * form. A null/absent expiry means lifetime access.
 */
export function entitledFromPayload(
  event: Record<string, unknown>,
  now: number = Date.now(),
): boolean | null {
  const ids = Array.isArray(event.entitlement_ids)
    ? event.entitlement_ids as string[]
    : typeof event.entitlement_id === "string"
    ? [event.entitlement_id]
    : null;
  if (ids == null) return null;
  if (!ids.includes(ENTITLEMENT)) return false;

  const expiry = event.expiration_at_ms as number | null | undefined;
  return expiry == null || expiry > now;
}

export type Action =
  | { action: "write"; isMember: true; source: "payload"; reason: string }
  | { action: "skip"; reason: string }
  | { action: "consult-api"; reason: string };

/**
 * What to do with an event, before any network call.
 *
 * The two rules that matter:
 *   1. A grant event is decided from the payload — never from a fresh API lookup
 *      that could race the purchase and come back "not entitled".
 *   2. A grant event may only ever grant. If the payload doesn't confirm the
 *      entitlement we write nothing at all, rather than risk revoking someone who
 *      just paid.
 */
export function planFor(
  event: Record<string, unknown>,
  now: number = Date.now(),
): Action {
  const type = event.type as string | undefined;
  const cls = classify(type);
  const fromPayload = entitledFromPayload(event, now);

  if (cls === "grant") {
    if (fromPayload === true) {
      return {
        action: "write",
        isMember: true,
        source: "payload",
        reason: `grant event ${type}: payload confirms ${ENTITLEMENT}`,
      };
    }
    return {
      action: "skip",
      reason: `grant event ${type} without a confirming entitlement in the payload — not writing (a purchase must never revoke)`,
    };
  }

  if (cls === "revoke") {
    return { action: "consult-api", reason: `revoke event ${type}: confirming against the API before revoking` };
  }

  return { action: "consult-api", reason: `neutral event ${type ?? "(none)"}: resolving from the API` };
}
