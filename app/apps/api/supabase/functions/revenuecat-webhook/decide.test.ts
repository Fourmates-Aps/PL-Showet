// Run: deno test apps/api/supabase/functions/revenuecat-webhook/decide.test.ts
//
// The two INITIAL_PURCHASE / INVOICE_ISSUANCE bodies below are the real events from
// the August 2026 incident (amagnusson92), kept verbatim so the regression is pinned
// to what actually happened rather than to a hand-written approximation.
import { assertEquals } from "jsr:@std/assert@1";
import { classify, entitledFromPayload, planFor } from "./decide.ts";

const NOW = Date.parse("2026-08-17T14:00:00Z");

const initialPurchase = {
  type: "INITIAL_PURCHASE",
  app_user_id: "456d0ecf-8785-49ec-bd1f-e432d1ba9f85",
  entitlement_ids: ["pl_klubben"],
  entitlement_id: null,
  expiration_at_ms: 1818511137333, // 2027-08-17
  store: "RC_BILLING",
};

const invoiceIssuance = { ...initialPurchase, type: "INVOICE_ISSUANCE" };

Deno.test("grant event with a confirming payload grants access", () => {
  const plan = planFor(initialPurchase, NOW);
  assertEquals(plan.action, "write");
  if (plan.action === "write") {
    assertEquals(plan.isMember, true);
    assertEquals(plan.source, "payload");
  }
});

Deno.test("INVOICE_ISSUANCE is treated as a grant, not a neutral lookup", () => {
  // This is the event that arrived alongside the purchase. Classifying it as
  // neutral would send it to the API, where a not-yet-propagated purchase can
  // answer "not entitled" and overwrite the good write from its twin.
  assertEquals(classify("INVOICE_ISSUANCE"), "grant");
  assertEquals(planFor(invoiceIssuance, NOW).action, "write");
});

Deno.test("a grant event NEVER revokes, even with no entitlement in the payload", () => {
  // The core regression: a purchase-shaped event must never end in is_member=false.
  const stripped = { ...initialPurchase, entitlement_ids: [], entitlement_id: null };
  const plan = planFor(stripped, NOW);
  assertEquals(plan.action, "skip");

  const noEntitlementField = { type: "RENEWAL", app_user_id: "x" };
  assertEquals(planFor(noEntitlementField, NOW).action, "skip");
});

Deno.test("an already-expired grant event does not grant", () => {
  const expired = { ...initialPurchase, expiration_at_ms: Date.parse("2026-01-01T00:00:00Z") };
  assertEquals(planFor(expired, NOW).action, "skip");
});

Deno.test("CANCELLATION does not revoke — access runs to the period end", () => {
  // Auto-renew off is not loss of access. Revoking here would cut off users who
  // are still paid up, which is the opposite failure of the one we just fixed.
  assertEquals(classify("CANCELLATION"), "neutral");
});

Deno.test("EXPIRATION consults the API before revoking", () => {
  const plan = planFor({ type: "EXPIRATION", entitlement_ids: [], expiration_at_ms: 1 }, NOW);
  assertEquals(plan.action, "consult-api");
});

Deno.test("entitlement matching", () => {
  assertEquals(entitledFromPayload({ entitlement_ids: ["pl_klubben"], expiration_at_ms: null }, NOW), true);
  assertEquals(entitledFromPayload({ entitlement_ids: ["something_else"], expiration_at_ms: null }, NOW), false);
  assertEquals(entitledFromPayload({ entitlement_id: "pl_klubben", expiration_at_ms: null }, NOW), true);
  // No entitlement field at all => "I don't know", so the caller can fall back.
  assertEquals(entitledFromPayload({ type: "TEST" }, NOW), null);
});

Deno.test("lifetime entitlements (no expiry) stay active", () => {
  assertEquals(entitledFromPayload({ entitlement_ids: ["pl_klubben"] }, NOW), true);
});
