# Migrate Legacy Frisbii Members onto RevenueCat — Full Implementation Brief

> **For agentic workers:** execute with `superpowers:subagent-driven-development` (fresh subagent per task, review between). Steps use `- [ ]`.

**Goal:** Make every active Frisbii (legacy) subscription active in RevenueCat as the single entitlement source *without the user re-subscribing mid-period*, then move each user to RC Web Billing when their Frisbii period ends, and retire the Frisbii pipeline — with zero double-charging and no access gaps.

**Architecture:** Bridge each active Frisbii sub into RevenueCat with a **promotional `pl_klubben` entitlement** time-boxed to that user's `next_period_start_date` (grant-until-timestamp, verified live). The legacy sync cron extends the grant each Frisbii renewal and lets it expire (or revokes it) when Frisbii lapses — self-healing. Once every active legacy user carries a grant, membership reads collapse from `is_member OR is_legacy_member` to `is_member` alone. Near each user's period end (soft window → hard deadline) an in-app gate routes them to the existing RC Web Billing checkout, which already cancels the Frisbii sub on success.

**Tech stack:** Supabase edge functions (Deno), Postgres migrations, RevenueCat REST v1 (secret key), Expo/React Native web, Next.js admin.

---

## Global Constraints

- **Entitlement id = `pl_klubben`** (only one; confirmed `revenuecat-webhook/index.ts:9`). Every grant/check uses it verbatim.
- **Promo grant/revoke = RevenueCat v1 secret key** `REVENUECAT_API_KEY`, base `https://api.revenuecat.com/v1` — the same secret the webhook already uses for `/v1/subscribers`. No new RC secret.
- **`app_user_id` = Supabase `profiles.id`** everywhere.
- **`is_member` is service-role-only** (column-privilege revoke, `20260801134935_lock_profile_is_member.sql`). All writes go through `supabaseAdmin` in edge functions; never from the client.
- **No double-charge, ever.** Frisbii cancel keeps access to period end (`notice_periods_after_current: true`, `subscription-legacy-cancel/index.ts`). RC re-sub must fully overlap the Frisbii tail, never bill on top of it.
- **Every RC batch call is idempotent, resumable, adaptively rate-limited** — re-granting overwrites safely; honor `429` + `Retry-After`; persist per-user status so re-runs skip done rows.
- **Dry-run before any real 12k write.** Backfill + cutover run log-only first.
- Verified API facts: grant `POST /v1/subscribers/{id}/entitlements/{ent}/promotional` body `{end_time_ms}`; revoke `POST .../revoke_promotionals`; a granted promo shows in `GET /v1/subscribers/{id}` as active with `expires_date`; granting auto-creates the subscriber. The webhook active-check (`revenuecat-webhook/index.ts:33-38`) is expiry-based and store-agnostic, so it accepts the promo grant.

---

## Phase 0 — Pre-flight (BLOCKING — requester-owned; no code ships until these clear)

- [ ] **P0.1 Product + finance sign-off** to reverse the prior "no forced migration" decision; choose the soft-window length and the hard **deadline date** → record as config `FRISBII_MIGRATION_DEADLINE` (ISO).
- [ ] **P0.2 Rotate the leaked Frisbii key.** `subscription-legacy-sync/index.ts:6` hardcodes a **live** private key (`priv_4c1c2eb1bec12c64f0ef56d42c596b78`) — it is in git history, treat as compromised. Rotate in the Frisbii dashboard, then `npx supabase secrets set REEPAY_API_KEY=<new>`. (The code switch to `Deno.env.get` is Task 2.1.)
- [ ] **P0.3 Reconcile schema drift with `npx supabase db pull`** (from `app/`). These exist in the live DB but **no migration creates them**: the `legacy_subscriptions.renewing` column, the `legacy_subscriptions` RLS read policy, and the `subscription-legacy-sync` cron schedule. Pull them into a migration so later files sit on the true schema. Also pull the current definitions of the six gating objects in Phase 2 (they may have been redefined out-of-repo).
- [ ] **P0.4 Locate the external scheduler** that POSTs `subscription-legacy-sync` with `x-cron-secret` (there is no in-repo `cron.schedule` for it) — the ongoing grant/extend rides on it; confirm cadence.
- [ ] **P0.5 Capture the real Frisbii `state` vocabulary.** The sync stores `subscriptionData.state` verbatim and logs the full response (`subscription-legacy-sync/index.ts:71-73`). Read those logs to enumerate the actual values (e.g. `active`, `dunning`, `expired`, `cancelled`, `on_hold`, `pending`) so Task 2.2's "terminal vs still-covered" logic is correct rather than guessed.

---

## Phase 1 — RevenueCat entitlement bridge

### Task 1.1 — Shared RC admin helper

**Files:** Create `app/apps/api/supabase/functions/_shared/revenuecatAdmin.ts`

```ts
// Server-side RevenueCat v1 admin helpers: grant / revoke a promotional entitlement.
// Bridges an active Frisbii (legacy) subscription into RevenueCat as the single
// entitlement source without the user re-subscribing. The grant is time-boxed to the
// user's paid Frisbii period end (end_time_ms) and re-extended each renewal by the
// legacy sync cron, so it self-expires exactly when Frisbii coverage ends.
//
// Auth: REVENUECAT_API_KEY — the v1 SECRET key the webhook already uses for
// /v1/subscribers. Promotional grant/revoke require a secret key.
const RC_BASE = "https://api.revenuecat.com/v1";
const ENTITLEMENT = "pl_klubben";

function apiKey(): string {
  const k = Deno.env.get("REVENUECAT_API_KEY");
  if (!k) throw new Error("Missing REVENUECAT_API_KEY");
  return k;
}

// Adaptive fetch: retry on 429 (honoring Retry-After) and transient 5xx, bounded.
async function rcFetch(path: string, init: RequestInit, attempt = 0): Promise<Response> {
  const res = await fetch(`${RC_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init.headers ?? {}),
    },
  });
  if ((res.status === 429 || res.status >= 500) && attempt < 5) {
    const retryAfter = Number(res.headers.get("Retry-After"));
    const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
      ? retryAfter * 1000
      : Math.min(2 ** attempt * 500, 8000);
    await new Promise((r) => setTimeout(r, waitMs));
    return rcFetch(path, init, attempt + 1);
  }
  return res;
}

/** Grant/extend the pl_klubben promo entitlement until endTimeMs (Unix ms). Idempotent. */
export async function grantPromotionalEntitlement(appUserId: string, endTimeMs: number): Promise<void> {
  const res = await rcFetch(
    `/subscribers/${encodeURIComponent(appUserId)}/entitlements/${ENTITLEMENT}/promotional`,
    { method: "POST", body: JSON.stringify({ end_time_ms: endTimeMs }) },
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`RC grant failed (${res.status}): ${body.slice(0, 300)}`);
  }
}

/** Revoke all pl_klubben promo grants for the user. 404 (never existed) = no-op success. */
export async function revokePromotionalEntitlement(appUserId: string): Promise<void> {
  const res = await rcFetch(
    `/subscribers/${encodeURIComponent(appUserId)}/entitlements/${ENTITLEMENT}/revoke_promotionals`,
    { method: "POST" },
  );
  if (!res.ok && res.status !== 404) {
    const body = await res.text().catch(() => "");
    throw new Error(`RC revoke failed (${res.status}): ${body.slice(0, 300)}`);
  }
}
```

- [ ] Write the helper. **Verify (no Deno test infra in repo):** deploy to staging, call grant for one test `app_user_id`, confirm via `GET /v1/subscribers/{id}` the entitlement is active with `expires_date == endTimeMs`; call revoke, confirm gone.

### Task 1.2 — Bridge-state tracking columns

**Files:** Create `app/supabase/migrations/<ts>_legacy_rc_bridge.sql` (author **after** P0.3 `db pull`).

```sql
-- Per-user RevenueCat promotional-bridge state (legacy_subscriptions is 1:1 to profiles).
alter table public.legacy_subscriptions
  add column if not exists rc_bridge_status text
    check (rc_bridge_status in ('pending','synced','failed')) default 'pending',
  add column if not exists rc_bridge_granted_until timestamptz,
  add column if not exists rc_bridge_synced_at timestamptz,
  add column if not exists rc_bridge_error text;
```

- [ ] Apply on staging; `pnpm types` (both apps) so `rc_bridge_*` land in `database.types.ts`.

### Task 2.1 — Legacy sync: env key + broaden query

**Files:** Modify `app/apps/api/supabase/functions/subscription-legacy-sync/index.ts`

- [ ] Replace the hardcoded key (`:6`) with env + guard:
```ts
const REEPAY_API_KEY = Deno.env.get("REEPAY_API_KEY");
// inside Deno.serve, after cronGuard:
if (!REEPAY_API_KEY) return res.error(new Error("Missing REEPAY_API_KEY"), 500);
```
(move the `btoa` auth to read this value; keep `fetchReepay` signature).
- [ ] Broaden the row query (`:32-36`): drop `.lt("next_period_start_date", now)` so **all** `state = "active"` rows are refreshed and (re)granted each run (re-granting is idempotent; the helper rate-limits). Keep `.eq("state","active")`. *(Tradeoff: processes all active rows per run; acceptable for a periodic cron, and the grant call is cheap. If load matters, add `or rc_bridge_status <> 'synced' or rc_bridge_granted_until < next_period_start_date` later.)*

### Task 2.2 — Legacy sync: grant + is_member + status per user

**Files:** Modify `subscription-legacy-sync/index.ts` (inside the per-user loop, after the existing `legacy_subscriptions` update succeeds, replacing the current `if (updateError) continue;` tail).

```ts
import { grantPromotionalEntitlement, revokePromotionalEntitlement } from "../_shared/revenuecatAdmin.ts";
// ...
const nextStart = subscriptionData.next_period_start;
// "Still covered" = active with a future period end. Revoke only on terminal states
// where the paid period is truly over — confirm the exact set from P0.5 Frisbii logs.
const stillCovered = subscriptionData.state === "active" && nextStart && Date.parse(nextStart) > Date.now();

try {
  if (stillCovered) {
    const endTimeMs = Date.parse(nextStart);
    await grantPromotionalEntitlement(user.user_id, endTimeMs);
    await supabaseAdmin.from("profiles").update({ is_member: true }).eq("id", user.user_id);
    await supabaseAdmin.from("legacy_subscriptions").update({
      rc_bridge_status: "synced",
      rc_bridge_granted_until: new Date(endTimeMs).toISOString(),
      rc_bridge_synced_at: new Date().toISOString(),
      rc_bridge_error: null,
    }).eq("user_id", user.user_id);
  } else {
    // Period truly ended / cancelled: let the grant expire; hard-revoke to be safe and
    // reflect it in is_member. (If they've already re-subscribed on RC, their real RC
    // sub — a non-promotional entitlement — keeps is_member true via the webhook.)
    await revokePromotionalEntitlement(user.user_id);
    await supabaseAdmin.from("profiles").update({ is_member: false }).eq("id", user.user_id);
    await supabaseAdmin.from("legacy_subscriptions").update({
      rc_bridge_status: "synced",
      rc_bridge_granted_until: null,
      rc_bridge_synced_at: new Date().toISOString(),
    }).eq("user_id", user.user_id);
  }
} catch (e) {
  console.error(`[bridge] user ${user.user_id}:`, e);
  await supabaseAdmin.from("legacy_subscriptions").update({
    rc_bridge_status: "failed",
    rc_bridge_error: String(e).slice(0, 300),
  }).eq("user_id", user.user_id);
}
```

**Two correctness notes for the implementer:**
1. **Do not set `is_member = false` on a user who has already migrated to a real RC sub.** Before the revoke branch writes `false`, guard it: skip the profiles write if the user has a non-promotional active `pl_klubben` (or simply never let the sync touch users whose Frisbii row is gone). Simplest: after re-sub, the Frisbii sub is cancelled → its state becomes non-active with a past period → this branch revokes the (already-absent) promo and would wrongly flip `is_member=false` even though RC bills them. **Fix:** in the revoke branch, re-derive membership from RC (`GET /v1/subscribers/{id}` via the webhook's `hasActiveEntitlement`) instead of hard-writing `false`; only write `false` if RC shows no active entitlement. Extract `hasActiveEntitlement` from the webhook into `_shared/revenuecatAdmin.ts` and reuse it.
2. **Comped rows** (`payment_id === "0"`, `:56-58`) still `continue` before this block — they are never bridged. Product decision (P0.1): comped legacy members should keep access → grant them a long-dated/lifetime `pl_klubben` in the backfill (Task 3.1), or remove the `continue` and grant with a far-future `end_time_ms`.

- [ ] Implement. **Verify on staging:** one active Frisbii row → grant present + `is_member=true` + `rc_bridge_status='synced'`; a row forced to a past `next_period_start` → revoked + membership re-derived from RC; re-run → idempotent (no duplicate effect).

### Task 3.1 — One-time backfill runner (`rc-resync-members`)

**Files:** Create `app/apps/api/supabase/functions/rc-resync-members/index.ts` (fills the existing empty stub dir). Register in `app/supabase/config.toml`.

Resumable, batched, dry-run-first. Iterates `state="active"` rows where `rc_bridge_status <> 'synced'`, grants + sets `is_member` + writes status. Body: `{ dryRun?: boolean, limit?: number }`. cronGuard-protected.

```ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { grantPromotionalEntitlement } from "../_shared/revenuecatAdmin.ts";
import { res } from "../_utils/res.ts";

Deno.serve(async (req) => {
  try {
    cronGuard(req);
    if (req.method !== "POST") return res.error(new Error("Method Not Allowed"), 405);
    const { dryRun = true, limit = 500 } = await req.json().catch(() => ({}));

    const { data: rows, error } = await supabaseAdmin
      .from("legacy_subscriptions")
      .select("user_id, next_period_start_date, payment_id, rc_bridge_status")
      .eq("state", "active")
      .neq("rc_bridge_status", "synced")
      .limit(limit);
    if (error) return res.error(new Error(error.message));

    let granted = 0, skipped = 0, failed = 0;
    for (const row of rows ?? []) {
      const end = row.next_period_start_date ? Date.parse(row.next_period_start_date) : NaN;
      if (!Number.isFinite(end) || end <= Date.now()) { skipped++; continue; }
      if (dryRun) { granted++; continue; }
      try {
        await grantPromotionalEntitlement(row.user_id, end);
        await supabaseAdmin.from("profiles").update({ is_member: true }).eq("id", row.user_id);
        await supabaseAdmin.from("legacy_subscriptions").update({
          rc_bridge_status: "synced",
          rc_bridge_granted_until: new Date(end).toISOString(),
          rc_bridge_synced_at: new Date().toISOString(),
          rc_bridge_error: null,
        }).eq("user_id", row.user_id);
        granted++;
      } catch (e) {
        failed++;
        await supabaseAdmin.from("legacy_subscriptions").update({
          rc_bridge_status: "failed", rc_bridge_error: String(e).slice(0, 300),
        }).eq("user_id", row.user_id);
      }
    }
    return res.success(JSON.stringify({ dryRun, processed: rows?.length ?? 0, granted, skipped, failed }));
  } catch (e) {
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});
```

- [ ] Implement + register. **Run order:** `{dryRun:true}` first (log counts), then `{dryRun:false, limit:500}` repeatedly until `processed:0` (each call drains a batch since synced rows drop out of the query — naturally resumable). Spot-check a handful in RevenueCat + `profiles`.

---

## Phase 2 — Collapse reads onto `is_member` (absorbs the prior tidy-badger merge)

**Gate:** run only after Phase 1 backfill shows every active legacy user has `is_member=true` (compare `count(is_member)` vs `count(is_legacy_member AND legacy active)`).

### Task 4.1 — Gating-object migration

**Files:** Create `app/supabase/migrations/<ts>_unify_membership_gating.sql`. **Pull live defs first (P0.3).** Apply this substitution to every object: `(p.is_member OR p.is_legacy_member)` → `p.is_member`; `(NOT p.is_member AND NOT p.is_legacy_member)` → `NOT p.is_member`.

Objects (latest known locations — re-pull before writing):
- Policy `insert_league_if_member_or_not_part_of_any_leagues` on `public.fixtures_leagues` → `DROP POLICY IF EXISTS` + `CREATE POLICY` (no `CREATE OR REPLACE POLICY`).
- Policy `"Members can view other submissions when match open"` on `public.fixtures_submissions` → drop + recreate.
- `private.draw_winner(_type public."DrawType")` → `CREATE OR REPLACE FUNCTION` (signature unchanged).
- `public.get_user_ids_for_round_summary` — **both** overloads (`uuid, integer` and `uuid, smallint`) → `CREATE OR REPLACE`.
- `public.get_user_ids_for_deadline_by_round(uuid, smallint)` → `CREATE OR REPLACE`.
- `public.get_user_ids_for_before_match_start()` → `CREATE OR REPLACE`.

Worked example (policy — pattern for both policies):
```sql
drop policy if exists "Members can view other submissions when match open" on public.fixtures_submissions;
create policy "Members can view other submissions when match open" on public.fixtures_submissions
for select using (
  user_id = auth.uid()
  or (exists (/* ...fixtures_matches open check, unchanged... */)
      and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_member = true))
);
```

- [ ] Author against pulled defs; apply on staging; confirm a bridged legacy user (now `is_member=true`) keeps league-insert / submissions-view / notification eligibility.

### Task 4.2 — Read-site simplifications

- [ ] `app/apps/expo-app/utils/isMember.ts`:
```ts
import { Profile } from "@/types/Profile";
export const isMember = (profile?: Pick<Profile, "is_member"> | null) =>
  profile?.is_member ?? false;
```
- [ ] `app/apps/api/supabase/functions/mux-token/index.ts:93-100` — select/read `is_member` only:
```ts
const { data: profile } = await supabaseAdmin.from("profiles").select("is_member").eq("id", userData.user.id).single();
const isMember = !!profile?.is_member;
```
- [ ] `app/apps/admin/src/app/api/notifications/stats/route.ts` — replace all three `profiles!inner(is_member, is_legacy_member)` + `.or('is_member.eq.true,is_legacy_member.eq.true', {referencedTable:'profiles'})` with `profiles!inner(is_member)` + `.eq('profiles.is_member', true)`; the non-members query (`:57-62`) → single `.eq('profiles.is_member', false)`.

### Task 4.3 — Admin members chart → unified + billing-source split

**Files:** `app/apps/admin/src/app/dashboard/overview/@members/page.tsx` (and the orphaned `features/overview/components/pie-graph.tsx`, same edit).

Post-backfill `is_legacy_member=true` implies `is_member=true`, so counts become mutually exclusive:
```ts
const [{ count: legacyCount }, { count: totalCount }] = await Promise.all([
  supabase.from('profiles').select('*', { head: true, count: 'exact' }).eq('is_member', true).eq('is_legacy_member', true),
  supabase.from('profiles').select('*', { head: true, count: 'exact' }).eq('is_member', true),
]);
const revenueCat = (totalCount ?? 0) - (legacyCount ?? 0);
```
Headline = `totalCount`. Segments = `revenueCat` ("RevenueCat") vs `legacyCount` ("Frisbii / legacy billing"). Retitle `CardTitle` "Members vs Legacy Members" → "Members", `CardDescription` → "By billing source".

- [ ] Edit both files; `pnpm admin build` clean.

---

## Phase 3 — Settings bridge-awareness + deferred re-subscribe

### Task 5.1 — `useLegacySubscription` must not throw for RC-only users

**Files:** `app/apps/expo-app/api/subscription.ts:33-51`

```ts
export const useLegacySubscription = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const user_id = useUserProfileId();
  return useQuery({
    queryKey: ["legacy_subscription", user_id],
    enabled: enabled && !!user_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("legacy_subscriptions").select("*").eq("user_id", user_id!).maybeSingle();
      if (error) throw error;
      return data; // null when no legacy row (no PGRST116 throw)
    },
  });
};
```
Update callers to tolerate `null`.

### Task 5.2 — Bridge-aware settings branch (web + native)

**Problem:** a bridged legacy user has an active *promotional* `pl_klubben` → `hasActiveSubscription(entitlements)` is true → they land on the RC `InAppPurchaseSubscription` branch, whose cancel/portal **refuse `store === "promotional"`** (`subscription-cancel/index.ts:76`, `subscription-portal/index.ts:75-76`). They'd lose Frisbii cancel/resume.

**Files:** `app/apps/expo-app/app/(protected)/settings/subscription.web.tsx` (and native `subscription.tsx` — read it and mirror).

In `SubscriptionWeb` (`:235-244`), detect the bridge and force the legacy UI:
```ts
const { data: activeEnt } = useActiveEntitlement();
const isPromoBridge = String(activeEnt?.store ?? "").toLowerCase() === "promotional";
// render <ReepaySubscription/> when isPromoBridge (Frisbii still the real biller),
// else the existing hasInAppPurchaseSubscription ? <InAppPurchaseSubscription/> : <ReepaySubscription/>
```
`ReepaySubscription` already reads `useLegacySubscription()` and offers cancel (→`/offboarding`) / resume. Confirm it renders for a promo-bridged user (their legacy row exists).

- [ ] Edit web + native; verify a bridged legacy user sees Frisbii cancel/resume, an RC-native member is unchanged, an RC-only user doesn't error.

### Task 5.3 — In-app migration gate

**Files:** New `app/apps/expo-app/components/subscription/FrisbiiMigrationGate.web.tsx`; mount in the protected home/dashboard.

Show a banner routing to `/member` (existing RC Web Billing checkout) when a user is a legacy payer approaching their boundary and has **not** yet migrated:
```ts
const { data: legacy } = useLegacySubscription({ enabled: true });
const { data: activeEnt } = useActiveEntitlement();
const store = String(activeEnt?.store ?? "").toLowerCase();
const alreadyMigrated = !!activeEnt && store !== "promotional"; // real RC sub
const end = legacy?.next_period_start_date ? new Date(legacy.next_period_start_date) : null;
const DEADLINE = new Date(process.env.EXPO_PUBLIC_FRISBII_MIGRATION_DEADLINE ?? "");
const nearEnd = end && (end.getTime() - Date.now() < 14 * 864e5); // ~14 days
const show = !!legacy && !alreadyMigrated && (legacy.renewing === false || nearEnd || Date.now() > DEADLINE.getTime());
// banner -> router.push("/member")
```
The existing web `handleBuy` (`app/(protected)/member/index.web.tsx:56-88`) already calls `cancelLegacySubscription()` on RC purchase success → Frisbii `renewing=false`, access to period end. **No double-charge:** the new RC sub starts now but the Frisbii tail is already paid; confirm RC's first charge aligns to a full period (pricing parity is a P0.1 product item).

- [ ] Build the gate; verify it appears for a near-end legacy user, routes to checkout, disappears after a successful RC sub, and never shows for RC-native members.

*(Optional polish — a unified `components/member/useMembershipDisplayInfo.ts` hook to show tier + renewal from RC-or-legacy in one card. Not required; the settings screens already render renewal per branch.)*

---

## Phase 4 — Cutover & Frisbii retirement (post-migration, separate PRs)

- [ ] **Soft window:** everyone bridged; access via `is_member`; gate shown only near each user's period end.
- [ ] **Deadline (`FRISBII_MIGRATION_DEADLINE`):** batch-cancel remaining active Frisbii auto-renewals via `subscription-legacy-cancel` (access kept to period end); gate becomes mandatory.
- [ ] **After all periods cycle:** stop the external sync cron; deprecate `subscription-legacy-sync` / `-cancel` / `-resume`; drop `is_legacy_member` gating remnants + the bridge columns (new migration).
- [ ] **Comms** (soft-window notice, deadline reminders) — product/ops owned; expose "who's un-migrated" from `rc_bridge_status` + `legacy_subscriptions`.

---

## Critical files

| File | Change |
|---|---|
| `_shared/revenuecatAdmin.ts` (new) | grant/revoke promo + rate-limited fetch + shared `hasActiveEntitlement` |
| `subscription-legacy-sync/index.ts` | env key, broaden query, grant/extend + `is_member` + status |
| `rc-resync-members/index.ts` (fill stub) | resumable dry-run-first backfill |
| `migrations/<ts>_legacy_rc_bridge.sql` | bridge-status columns |
| `migrations/<ts>_unify_membership_gating.sql` | redefine 6 gating objects → `is_member` (after `db pull`) |
| `utils/isMember.ts`, `mux-token/index.ts` | read `is_member` only |
| `api/subscription.ts` | `useLegacySubscription` `enabled` + `maybeSingle` |
| `settings/subscription.web.tsx` + `.tsx` | bridge-aware branch (`store==="promotional"` → Frisbii UI) |
| `components/subscription/FrisbiiMigrationGate.web.tsx` (new) | period-end re-sub gate → `/member` |
| admin `@members/page.tsx`, `pie-graph.tsx`, `notifications/stats/route.ts` | unified `is_member` reporting |

## Verification (end-to-end)

1. **Helper:** grant with `end_time_ms` on staging RC → `GET /v1/subscribers/{id}` active w/ matching `expires_date`; revoke clears it; force a 429 to confirm backoff.
2. **Sync/backfill (staging, dry-run → live on a few):** active row → grant + `is_member=true` + `synced`; past-period row → revoke + membership re-derived from RC; re-run idempotent.
3. **Read-collapse:** apply Phase 2 on staging; bridged legacy user keeps fixtures/mux/notification access with `is_legacy_member` ignored; `npx tsc --noEmit` clean in `apps/expo-app`, `apps/api`, `apps/admin`; `pnpm admin build` clean.
4. **Settings:** bridged legacy user sees Frisbii cancel/resume (not the RC promotional dead-end); RC-only user doesn't error; RC-native member unaffected.
5. **Re-subscribe:** gate near period end → `/member` checkout → on success `pl_klubben` becomes a real Web Billing entitlement, `cancelLegacySubscription` fires (Frisbii `renewing=false`, access to period end); audit no double-billing window.
6. **Admin:** one member total + billing-source split summing to it; notification stats match.

## Out of scope

- `/v1/receipts` Apple/Google receipt import (infeasible for Frisbii; not applicable).
- Rotating the hardcoded service_role JWT in `_shared/supabaseAdmin.ts` (pre-existing; security follow-up).
- Email/comms infrastructure (product/ops).
- New plan tiers/intervals (Monthly + Yearly only).
