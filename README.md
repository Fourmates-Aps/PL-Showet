# Where we are

Working-state notes so this can be picked up cold. Paused 18 Aug 2026 to handle other changes.

For how the codebase is organised, see [CLAUDE.md](CLAUDE.md).
For the legacy Frisbii → RevenueCat migration plan (separate workstream, not started), see [PLAN.md](PLAN.md).

---

## TL;DR

A support ticket ("I paid but have no access") turned out to be **42 paying customers locked
out** — about 1 in 5 active subscribers. All 42 were restored on 17–18 Aug.

The root cause is fixed in code but **not yet deployed**. Two unrelated security issues were
found along the way and are **still open**.

---

## Uncommitted work in the tree

Nothing has been committed. `git status` should show exactly this:

### 1. Webhook hardening — built + tested, NOT deployed

| File | |
|---|---|
| `app/apps/api/supabase/functions/revenuecat-webhook/decide.ts` | new — the membership decision rules, pure/dependency-free |
| `app/apps/api/supabase/functions/revenuecat-webhook/decide.test.ts` | new — 8 tests, all passing |
| `app/apps/api/supabase/functions/revenuecat-webhook/index.ts` | modified — uses those rules, writes an audit log |
| `app/supabase/migrations/20260818090000_membership_events.sql` | new — the audit table |
| `app/apps/api/deno.lock` | modified — adds `@std/assert` for the test file (belongs with this commit) |

Run the tests:

```bash
cd app/apps/api && npx deno@2 test supabase/functions/revenuecat-webhook/decide.test.ts
```

**To go live** (in this order):

1. Paste `20260818090000_membership_events.sql` into the Supabase SQL editor.
   Do NOT use `supabase db push` — see landmines below.
2. `npx supabase functions deploy revenuecat-webhook` (confirm the link target first).
3. `pnpm types` — then the `as unknown as` cast in `record()` in `index.ts` can be deleted.

### 2. Import-casing fix — safe to commit on its own

`Modal.web.tsx` was tracked under `components/modal/` while its siblings were under
`components/Modal/`. Windows/macOS hide this; Linux build servers do not, so native builds
would have failed to resolve `Modal.tsx` there.

- renamed `components/modal/Modal.web.tsx` → `components/Modal/Modal.web.tsx`
- fixed the import casing in 4 files: `fixtures/league/[id].tsx`, `input/select/SelectModal.tsx`,
  `mediaPlayer/Chromecast.tsx`, `mediaPlayer/SleepTimer.tsx`

An audit script confirmed no other case mismatches anywhere in expo-app. Unrelated to the
incident — good standalone commit.

---

## The incident, condensed

**How access works:** payment → RevenueCat → webhook → `profiles.is_member` → content unlocks.
The webhook is the *only* thing that can grant access, and it only runs when RevenueCat sends
an event. Nothing else ever checks.

**What broke:**

- **1 Aug** — membership writes moved server-side; only the webhook can set `is_member`.
- **1–14 Aug** — the webhook read the entitlement from the wrong shape (the v1 API returns a
  flat map; the code expected the client-SDK `.active` shape), so it decided "not a member"
  every time. Every payment event in this window actively set customers to `false`.
- **14 Aug** — fixed in code (commit `9d49dd8`). **15 Aug** — deployed.
- After that, anyone with a payment event self-repaired. Anyone without one stayed broken —
  monthly subscribers up to a month, annual up to a year.
- **17 Aug** — one customer complained. That surfaced the other 41.

**Second fault found:** every purchase sends **two** events (`INITIAL_PURCHASE` and
`INVOICE_ISSUANCE`). The webhook only recognised the first; the second fell through to an API
lookup that can run before the purchase has propagated, answer "not entitled", and overwrite
its twin's correct write. A coin flip on every sale. `INVOICE_ISSUANCE` is now classified as a
grant event.

**Still unexplained:** for the reported customer, both events were inspected and *both* returned
`is_member: true` — yet the flag was `false` afterwards. Nothing else in the codebase can write
that column (no triggers; only 3 edge functions touch `profiles`, 2 of them read-only). The new
rules make this harmless regardless, and the audit log will identify the culprit if it recurs.

**The numbers** (RevenueCat export, 18 Aug):

| | |
|---|---|
| customers in export | 260 (190 active, 24 cancelled, 1 promo, 45 expired) |
| entitled to access | 215 |
| locked out | 42 (41 truly — 1 had access via `is_legacy_member`) |
| already paid by those 42 | $1,995 |
| `is_member = true` in DB | 295 — about 80 more than RevenueCat says should have it |

---

## Open items, in priority order

### 1. 🔴 Anyone can grant themselves free membership

`profiles` has `GRANT ALL` to `authenticated` plus a `FOR UPDATE USING (auth.uid() = id)`
policy. Migration `20260801134935_lock_profile_is_member.sql` revoked update on `is_member`
only — **`is_legacy_member` was never revoked**, and it unlocks exactly the same content
(`mux-token` checks `is_member OR is_legacy_member`, as do the member-gated RLS policies).

Any logged-in user can set it on their own row from the browser. Fix is one line:

```sql
revoke update ("is_legacy_member") on "public"."profiles" from "authenticated", "anon";
```

Worth reviewing the rest of the column list for anything else that shouldn't be user-writable.

### 2. 🔴 All ~11k user emails are publicly readable

`CREATE POLICY "Public profiles are viewable by everyone." ON profiles FOR SELECT USING (true)`
has no `TO` clause, so it applies to `anon` — and the anon key ships in the web bundle.

Harmless while `profiles.email` was always NULL. Migration
`20260814150000_backfill_profiles_email.sql` (14 Aug) filled it in, turning a deliberate setting
into a live exposure. GDPR-relevant for a Danish company.

Not yet verified against the live database — verify first, then restrict the policy or revoke
column access on `email`.

### 3. 🟠 No reconciliation anywhere

Nothing re-checks RevenueCat, so a single missed event = permanent lockout with no alert.
`rc-resync-members` is described in PLAN.md but was never built (the directory doesn't exist).

A nightly job comparing RevenueCat against `profiles.is_member` is the highest-value remaining
item — the difference between "broken for a day" and "broken until someone complains". Roughly
half a day.

### 4. 🟡 ~80 accounts may have access without paying

DB says 295 members, RevenueCat says 215 entitled. Likely left over from before 1 Aug, when the
client set `is_member` itself and nothing ever revoked it.

**Not confirmed** — the export used was a filtered subset (260 rows vs 2,129 active customers).
Revoking on partial data would create a second wave of complaints. Needs a full export first.

### 5. 🟡 No customer lookup in the admin panel

With ~11k users there is no way to look up a single customer anywhere in admin — the members
section is aggregate counts only. Every ticket like this one needs hand-written SQL. A basic
"find user → show membership + subscription state" screen would pay for itself quickly.

---

## Getting running again

```bash
cd app
npx pnpm@9.15.0 install     # NOT plain `pnpm install` — see landmines
pnpm app web                # website + web app  → localhost:8081
pnpm admin dev              # admin panel — needs apps/admin/.env filled in first
```

`apps/expo-app/.env` exists and works. `apps/admin/.env` was scaffolded with every required key
but **all values are blank** — they need pulling from the admin project's Vercel settings.

Two naming traps noted in that file's comments:

- the browser key is `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`, **not** the
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` that `apps/admin/DEPLOYMENT.md` documents
- set **both** `SUPABASE_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to the same service-role
  key — different route handlers read different names

---

## Landmines

- **pnpm version.** The repo pins `pnpm@9.15.0`; this machine has 11. pnpm 10+ ignores the
  `pnpm.overrides` block in `app/package.json`, which strips `ws` from `@supabase/realtime-js`
  and de-dupes `react-native-reanimated`. Installing with 11 drops both silently and Metro fails
  later in a confusing way. Use `npx pnpm@9.15.0 install`, or `corepack enable` once.

- **Supabase CLI link is unreliable.** `config.toml [remotes.main]` is production
  `cbcjdibvxujfpdkqnpsz`, but `supabase/.temp/` is absent in this checkout and previously pointed
  at the old dev project `ujktlmtulxvpbbdqgubk`. Always confirm the target before `db push` /
  `functions deploy`. Prefer the dashboard SQL editor for migrations.

- **Production database.** Apps point at live prod, ~11k real users. Never run the seed scripts
  (`supabase/seeds/*.seed.sql`) against it.

- **Import casing.** Metro keeps a case-sensitive file index even on Windows/macOS, and Linux
  build servers are genuinely case-sensitive. Match directory casing exactly.

- **Deno side effects.** Running `deno` in this workspace can add an npm `workspaces` field to
  `app/package.json` and create `app/deno.lock` at the workspace root. Both unwanted — check
  `git status` after any deno command. (`app/apps/api/deno.lock` is a different, tracked file and
  its current change is legitimate.)

- **`deno check` doesn't work here** — Supabase's own `edge-runtime.d.ts` needs `openai` types
  the local setup can't resolve. Pre-existing; affects untouched functions too. `deno test` works
  and does type-check what it imports.

---

## Working files in this folder

`check-mismatches.sql` and `fix-mismatches.sql` — generated during the incident, both already
run. Safe to delete; they contain user IDs but no emails.

The RevenueCat export (`filtered_customers.csv`) and the incident report were deleted. The
report can be regenerated from this file if it's needed for the client.

Consider adding `*.csv` to `.gitignore` before the next export — the last one held ~260 customer
email addresses loose in a git repo.
