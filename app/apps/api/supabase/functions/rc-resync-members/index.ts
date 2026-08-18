// Reconcile profiles.is_member against RevenueCat.
//
// Why this exists: membership is written server-side by revenuecat-webhook on each
// subscription lifecycle event. If a webhook is missed or fails, the DB drifts — a
// user is premium in RevenueCat but shows as free in the app. This function re-fetches
// each user's authoritative entitlement (the SAME `hasActiveEntitlement` the webhook
// uses) and reconciles `profiles.is_member`.
//
// Direction (two-way): is_member is set to match RC's pl_klubben entitlement.
//   • active in RC, is_member=false  -> upgrade to true
//   • inactive in RC, is_member=true -> downgrade to false (only when `downgrade`)
// Legacy (Frisbii) members are unaffected in practice: their access is gated by the
// separate is_legacy_member column (isMember = is_member OR is_legacy_member), so a
// downgrade here never removes a legacy member's access.
//
// Modes (body):
//   • userIds[]          -> reconcile exactly those profiles (fix reported users fast).
//   • fullScan:true      -> self-page through ALL profiles within a time budget. This is
//                           what the nightly pg_cron uses: one POST reconciles everyone.
//   • neither            -> reconcile a single keyset page (after -> nextAfter), for
//                           manual/scripted paging.
//
// Safety: `dryRun` defaults true — a first run only REPORTS what would change (with a
// sample) so downgrades can be reviewed before applying. RevenueCat has no bulk "list
// subscribers" API, so a scan is one GET /subscribers/{id} per profile, with bounded
// concurrency and 429/Retry-After handling.
//
// Auth: cronGuard (x-cron-secret). is_member is service-role-only, written via supabaseAdmin.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";
import { hasActiveEntitlement } from "../_shared/revenuecat.ts";

interface Body {
  /** true (default) = report only, apply nothing. */
  dryRun?: boolean;
  /** true (default) = also flip is_member true -> false when RC shows inactive. */
  downgrade?: boolean;
  /** Page size. */
  limit?: number;
  /** Keyset cursor: only profiles with id > after. */
  after?: string | null;
  /** Reconcile only these specific profile ids. */
  userIds?: string[] | null;
  /** How many RC lookups to run in parallel. */
  concurrency?: number;
  /** Self-page through every profile in this one invocation (nightly cron). */
  fullScan?: boolean;
}

type Row = { id: string; is_member: boolean | null };

// Soft wall-clock budget for a fullScan pass. Edge Functions are killed at the platform
// limit; stop cleanly before then and hand back a cursor instead of being aborted.
const FULLSCAN_BUDGET_MS = 120_000;

/** Run `fn` over items with at most `n` in flight. */
async function mapWithConcurrency<T>(items: T[], n: number, fn: (t: T) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (true) {
      const idx = next++;
      if (idx >= items.length) break;
      await fn(items[idx]);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, items.length)) }, worker));
}

async function selectPage(after: string | null, limit: number): Promise<Row[]> {
  let query = supabaseAdmin.from("profiles").select("id, is_member").order("id", { ascending: true }).limit(limit);
  if (after) query = query.gt("id", after);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Row[];
}

Deno.serve(async (req) => {
  try {
    cronGuard(req);
    if (req.method !== "POST") return res.error(new Error("Method Not Allowed"), 405);

    const apiKey = Deno.env.get("REVENUECAT_API_KEY");
    if (!apiKey) return res.error(new Error("Missing REVENUECAT_API_KEY"), 500);

    const {
      dryRun = true,
      downgrade = true,
      limit = 1000,
      after = null,
      userIds = null,
      concurrency = 8,
      fullScan = false,
    }: Body = await req.json().catch(() => ({}));

    let upgraded = 0;
    let downgraded = 0;
    let unchanged = 0;
    let failed = 0;
    let scanned = 0;
    const changes: { id: string; from: boolean; to: boolean }[] = [];

    const reconcile = async (row: Row) => {
      try {
        const active = await hasActiveEntitlement(row.id, apiKey);
        const current = !!row.is_member;
        if (active === current) {
          unchanged++;
          return;
        }
        // A downgrade (active=false, current=true) only proceeds when allowed.
        if (!active && !downgrade) {
          unchanged++;
          return;
        }
        if (!dryRun) {
          const { error } = await supabaseAdmin.from("profiles").update({ is_member: active }).eq("id", row.id);
          if (error) throw error;
        }
        if (active) upgraded++;
        else downgraded++;
        if (changes.length < 100) changes.push({ id: row.id, from: current, to: active });
      } catch (e) {
        failed++;
        console.error(`[rc-resync] ${row.id}:`, e);
      }
    };

    let nextAfter: string | null = null;

    if (userIds && userIds.length > 0) {
      const { data, error } = await supabaseAdmin.from("profiles").select("id, is_member").in("id", userIds);
      if (error) return res.error(new Error(error.message));
      const rows = (data ?? []) as Row[];
      await mapWithConcurrency(rows, concurrency, reconcile);
      scanned = rows.length;
    } else if (fullScan) {
      // Self-page through the whole base until exhausted or the time budget is hit.
      const startedAt = Date.now();
      let cursor = after;
      while (true) {
        const page = await selectPage(cursor, limit);
        if (page.length === 0) {
          cursor = null;
          break;
        }
        await mapWithConcurrency(page, concurrency, reconcile);
        scanned += page.length;
        cursor = page.length === limit ? page[page.length - 1].id : null;
        if (!cursor) break;
        // Out of time — return the cursor so a follow-up run can resume from here.
        if (Date.now() - startedAt >= FULLSCAN_BUDGET_MS) break;
      }
      nextAfter = cursor;
    } else {
      const page = await selectPage(after, limit);
      await mapWithConcurrency(page, concurrency, reconcile);
      scanned = page.length;
      nextAfter = page.length === limit ? page[page.length - 1].id : null;
    }

    return res.success(
      JSON.stringify({ dryRun, downgrade, fullScan, scanned, upgraded, downgraded, unchanged, failed, nextAfter, changes }),
    );
  } catch (e) {
    return res.error(e instanceof Error ? e : new Error("Unknown error"));
  }
});

/* Invoke examples (send the cron secret; dry-run first):

  # Fix specific reported users:
  curl -X POST "$SUPABASE_URL/functions/v1/rc-resync-members" \
    -H "Authorization: Bearer $ANON_KEY" -H "x-cron-secret: $CRON_SECRET" \
    -H "Content-Type: application/json" \
    -d '{"dryRun":true,"userIds":["<profile-uuid>"]}'

  # Whole base in one call (what the nightly pg_cron sends):
  curl ... -d '{"dryRun":false,"fullScan":true,"limit":1000}'
*/
