# Deploying the PL Showet web app to Vercel

Step-by-step guide to deploy **only the web build** of the Expo app
(`app/apps/expo-app`) to a **new Vercel account**.

The native iOS/Android apps are **not** built by Vercel — they ship through EAS.
Vercel only builds the Expo Router web export (a static single-page app).

---

## What actually gets deployed

- **Source:** `app/apps/expo-app` (this folder).
- **Build:** `expo export -p web` → static site in `dist/` (configured in
  `vercel.json` via `scripts/vercel-build-web.sh`).
- **Type:** SPA (`app.config.ts` sets `web.output: "single"`), so `vercel.json`
  already rewrites every path to `/` for client-side routing.
- **Backend:** unchanged. The web app talks to the **same Supabase project** and
  RevenueCat as production. Deploying to Vercel does **not** touch Supabase, edge
  functions, Mux, or the mobile apps.

You do **not** need to change any code. `vercel.json` and
`scripts/vercel-build-web.sh` already define the whole build.

---

## Prerequisites

1. **GitHub access** to `Fourmates-Aps/PL-Showet` (the repo Vercel will import).
2. A **new Vercel account** (and a team, if deploying under an org).
3. The **environment variable values** (see the table below). Get them from your
   current production setup — either the existing Vercel project's *Settings →
   Environment Variables*, or `app/apps/expo-app/.env.local` on your machine.

> These are all `EXPO_PUBLIC_*` keys. Expo bakes them into the client bundle at
> **build time**, so they are **public** by design. Only publishable keys belong
> here — the Supabase **anon** key, RevenueCat **public SDK** keys, the Mixpanel
> project token. **Never** put a Supabase `service_role` key, the Frisbii/Reepay
> private key, or any server secret in these — those live only in Supabase edge
> function secrets, not in this web build.

---

## Step 1 — Connect GitHub to the new Vercel account

1. Log in to the new account at <https://vercel.com>.
2. **Add New… → Project**.
3. **Import Git Repository** → connect the GitHub org **Fourmates-Aps** (install
   the Vercel GitHub App and grant it access to **PL-Showet**).
4. Pick **PL-Showet** and click **Import**.

If the repo doesn't appear, open *Vercel → Settings → Git → configure GitHub App*
and add the `Fourmates-Aps/PL-Showet` repository.

---

## Step 2 — Configure the project (before the first deploy)

On the import/configuration screen:

| Setting | Value |
|---|---|
| **Framework Preset** | **Other** (this repo pins `framework: null` in `vercel.json`) |
| **Root Directory** | `app/apps/expo-app` &nbsp;— click **Edit** and select this folder |
| **Build Command** | *leave default* — `vercel.json` runs `bash scripts/vercel-build-web.sh` |
| **Output Directory** | *leave default* — `vercel.json` sets `dist` |
| **Install Command** | *leave default* (`pnpm install`) |
| **Node.js Version** | **20** or **22** (Settings → General, if you need to pin it) |

**Root Directory is the one setting that matters most** — it must point at
`app/apps/expo-app`, the folder that contains `vercel.json`. Vercel detects the
pnpm workspace at the parent `app/` (via `pnpm-workspace.yaml` +
`packageManager: pnpm@9.15.0`) and installs the monorepo dependencies for you.

Everything else (build command, output dir, SPA rewrites, cache headers, the
`/grupperejse` redirect) comes from the checked-in `vercel.json` — don't override
it in the dashboard.

---

## Step 3 — Add the environment variables

*Settings → Environment Variables.* Add each key for **Production** (and
**Preview** if you want branch deploys to work). Values come from your existing
production config.

| Variable | Required | Notes |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_PROJECT_URL` | ✅ | `https://<ref>.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_API_KEY` | ✅ | Supabase **anon/publishable** key (not service_role) |
| `EXPO_PUBLIC_MIXPANEL_PROJECT_TOKEN` | ✅ | Client throws at import if missing — use a placeholder string if you truly have no Mixpanel |
| `EXPO_PUBLIC_REVENUECAT_API_KEY_WEB` | ✅ | RevenueCat **Web Billing** public key — this is the one web checkout uses |
| `EXPO_PUBLIC_REVENUECAT_API_KEY_IOS` | ⚠️ | Read at import; set the real value or a placeholder |
| `EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID` | ⚠️ | Read at import; set the real value or a placeholder |

> Do **not** set `EXPO_PUBLIC_BUILD_ID` — the build script fills it from the git
> commit SHA automatically and writes `dist/version.json`.

After changing env vars later, you must **redeploy** — Expo reads them at build
time, not at runtime.

---

## Step 4 — Deploy

1. Click **Deploy**.
2. Watch the build log. A healthy build shows: `pnpm install` →
   `expo export -p web` → "Exported: dist" → upload.
3. When it finishes, open the generated `*.vercel.app` URL and smoke-test:
   - Landing page (`/`) loads.
   - Deep links work on refresh (e.g. open `/oplev-podcasts`, hit reload — SPA
     rewrite should still serve the app, not a 404).
   - Log in and confirm Supabase + subscription state work.

---

## Step 5 — Custom domain (`plshowet.dk`)

Only after the deploy is verified.

1. *Settings → Domains → Add* → `plshowet.dk` (and `www.plshowet.dk`).
2. Vercel shows the DNS records to set. Typically:
   - Apex `plshowet.dk` → **A** record `76.76.21.21`
   - `www` → **CNAME** `cname.vercel-dns.com`
   *(Use whatever Vercel's panel shows — it's authoritative.)*
3. Update these records at your DNS provider and wait for verification.

> If the domain is still attached to the **old** Vercel project/account, remove it
> there first (old project → Domains → remove), or Vercel will refuse to add it to
> the new account. Expect a brief window of downtime during the switch — do it at a
> low-traffic time.

---

## Step 6 — Ongoing deploys

Once imported, Vercel auto-deploys:

- **Push to the production branch** (`main`) → new **Production** deploy.
- **Push any other branch / open a PR** → **Preview** deploy with its own URL.

No manual step needed after the initial setup.

---

## Alternative: deploy from the CLI (no Git import)

If you'd rather deploy manually from your machine:

```bash
npm i -g vercel
cd app/apps/expo-app
vercel login            # log into the NEW account
vercel link             # create/link the project (pick the new team)
# add env vars for the linked project:
vercel env add EXPO_PUBLIC_SUPABASE_PROJECT_URL production
vercel env add EXPO_PUBLIC_SUPABASE_API_KEY production
vercel env add EXPO_PUBLIC_MIXPANEL_PROJECT_TOKEN production
vercel env add EXPO_PUBLIC_REVENUECAT_API_KEY_WEB production
vercel env add EXPO_PUBLIC_REVENUECAT_API_KEY_IOS production
vercel env add EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID production
vercel --prod           # build + deploy to production
```

The CLI reads `vercel.json` the same way, so Root Directory =
`app/apps/expo-app` is implied by running the command from this folder.

---

## Verify the build locally first (optional but recommended)

```bash
cd app/apps/expo-app
pnpm install                 # from repo, run once
pnpm app build:web           # = expo export -p web  →  writes dist/
npx serve dist               # preview the static build at http://localhost:3000
```

If `dist/` builds and serves locally, Vercel will build it too.

---

## Troubleshooting

- **Install fails / "workspace not found":** confirm **Root Directory** is
  `app/apps/expo-app`. Vercel must be able to see the parent `app/pnpm-workspace.yaml`.
  In *Settings → General*, ensure the monorepo is detected (it is automatic for
  pnpm). As a fallback, set the Install Command to `pnpm install --frozen-lockfile`.
- **`postinstall` (`pnpm setup-skia-web`) fails:** it copies the Skia CanvasKit
  wasm for web. It runs automatically on install; if it errors, check the install
  log — it usually means the dependency tree didn't fully install (fix the
  install step above).
- **Wrong pnpm/Node version:** the repo pins `pnpm@9.15.0` via `packageManager` in
  `app/package.json`; Vercel uses corepack to honor it. Pin **Node 20/22** in
  project settings if the build complains.
- **Blank page or 404 on refresh of a sub-route:** that's SPA routing — the
  checked-in `vercel.json` already rewrites `/:path*` → `/`. Make sure you did
  **not** override the build/output settings in the dashboard.
- **Env change didn't take effect:** redeploy. `EXPO_PUBLIC_*` values are compiled
  into the bundle at build time.
- **Stale assets after deploy:** hashed `/_expo/*` assets are cached `immutable`;
  the HTML is `must-revalidate`. A hard refresh clears any cached shell.

---

## Reference: files that drive the deploy

- `app/apps/expo-app/vercel.json` — build command, output dir, SPA rewrites, cache
  headers, redirects.
- `app/apps/expo-app/scripts/vercel-build-web.sh` — runs `expo export -p web` and
  stamps `dist/version.json`.
- `app/apps/expo-app/app.config.ts` — `web.output: "single"` (SPA), Metro bundler.
- `app/package.json` — `packageManager: pnpm@9.15.0`, workspace root.
