# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

pnpm monorepo (`app/` is the workspace root):

- `app/apps/expo-app` — React Native / Expo mobile app (iOS, Android, web)
- `app/apps/admin` — Next.js 15 admin dashboard (deployed to Vercel)
- `app/packages/auth` — shared Supabase auth + database types consumed by both apps
- `app/supabase/` — migrations, seeds, edge functions, local Supabase config

## Commands

All commands run from `app/` (the workspace root).

### expo-app
```bash
pnpm app start              # Expo dev server
pnpm app ios                # run on physical device (requires APP_VARIANT=development)
pnpm app ios:simulator      # run on simulator
pnpm app android            # run on Android
pnpm app web                # run in browser
pnpm app test               # Jest (watch mode)
pnpm app lint               # Expo lint
```

### admin
```bash
pnpm admin dev              # Next.js dev server (Turbopack)
pnpm admin build            # production build
pnpm admin lint             # ESLint
pnpm admin lint:fix         # ESLint + Prettier
```

### root-level
```bash
pnpm lint                   # ESLint across all packages
pnpm format                 # Prettier across all packages
pnpm supabase:start         # start local Supabase stack (Docker required)
pnpm supabase:stop
pnpm types                  # regenerate Supabase TypeScript types for both apps
```

### Supabase CLI (run from `app/`)
```bash
npx supabase link --project-ref <ref>   # link to hosted project
npx supabase db push                    # apply migrations to linked project
npx supabase db pull                    # pull remote schema as new migration
npx supabase functions deploy <name>    # deploy edge function
```

### EAS (cloud builds)
```bash
pnpm app build:dev          # development build (iOS)
pnpm app build              # production build + auto-submit (both platforms)
pnpm app update:production  # OTA update to production channel
```

## Commit convention

Commits must follow [Conventional Commits](https://www.conventionalcommits.org/) — enforced by commitlint + husky.

## expo-app architecture

### Routing
expo-router (file-based). Route groups:
- `app/auth/` — unauthenticated flows
- `app/(protected)/` — requires auth + completed onboarding
- `app/(protected)/(tabs)/` — bottom tab navigator
- `app/welcome.tsx` — landing screen

Auth guard lives in `app/_layout.tsx`: checks `isSignedIn && didCompleteOnboarding` from Redux before rendering protected routes. Also enforces `minimumRequiredVersion` via semver comparison.

### State management
Redux Toolkit + redux-persist (AsyncStorage). Two slices:
- `redux/user.slice.ts` — auth state, onboarding, selected club, season
- `redux/mediaPlayer.slice.ts` — podcast/video player state

Import from `@/redux` (re-exports typed `useSelector`/`useDispatch`).

### Data fetching
TanStack React Query v5. All query keys are typed — see `api/client.ts` for the `QueryKey` union type. API modules in `api/` call Supabase directly or via edge functions. Use the typed `QueryKey` union when writing new queries.

### Supabase client
`supabase/client.ts` — typed with `Database` from `auth/supabase/database.types`. Requires env vars (exact names matter — the client throws if they're missing or misnamed):
```
EXPO_PUBLIC_SUPABASE_PROJECT_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_API_KEY=<anon key>
```

### Local dev env file
Create `apps/expo-app/.env.local`. Required vars to boot the app:
```
EXPO_PUBLIC_SUPABASE_PROJECT_URL=
EXPO_PUBLIC_SUPABASE_API_KEY=
EXPO_PUBLIC_MIXPANEL_PROJECT_TOKEN=   # required even in dev — throws at import time; use any placeholder string
EXPO_PUBLIC_REVENUECAT_API_KEY_IOS=
EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID=
EXPO_PUBLIC_REVENUECAT_API_KEY_WEB=
```
Restart the dev server after changing env vars — Expo reads them at startup, not via hot-reload.

### Styling
**react-native-unistyles v3** — do not use plain `StyleSheet` from react-native. Theme and breakpoints configured in `unistyles.ts`. Theme tokens live in `theme/` (colors, spacing, fonts, dimensions, motion). Always use theme tokens rather than hard-coded values. The Cursor rule at `.cursor/rules/react-native-unistyles.mdc` has full API reference.

### Platform-specific files
Files with `.web.ts` / `.web.tsx` suffix override the native implementation on web. Affected areas: subscription services (`services/subscription/`), notification handlers (`utils/useNotificationObserver`), Chromecast utilities. When editing one, check whether a `.web.` counterpart exists.

### Web landing page
`app/welcome.web.tsx` overrides `welcome.tsx` on web and renders the marketing landing page. Components live in `components/landing/`. Scroll animations use GSAP via `IntersectionObserver` — logic isolated in `components/landing/useScrollFade.web.ts` and `useMountAnim.web.ts`, with native no-op stubs at the same paths without `.web`. Never import `gsap` outside `.web.ts` files — it relies on browser globals.

### Import case sensitivity
Metro bundler is case-sensitive even on macOS. Directory `components/Modal/` must be imported as `@/components/Modal/Modal` — lowercase `modal/Modal` will fail at bundle time despite macOS being case-insensitive on disk. Apply this to all imports.

### Subscriptions
RevenueCat — `react-native-purchases` on native, `@revenuecat/purchases-js` on web. All service calls go through `services/subscription/` which has platform-split files. Entitlement check: `services/subscription/hasActiveSubscription.ts`.

### Error monitoring
Sentry (`@sentry/react-native`). Initialized in root `_layout.tsx`, disabled in dev (`enabled: !__DEV__`).

### Analytics
Mixpanel via `tracking/index.ts`. Event names defined in `tracking/events.ts`.

## admin architecture

Next.js 15 App Router. Auth via **Clerk** (not Supabase auth). Supabase used only for database reads/writes.

Key sections under `src/app/dashboard/`:
- `overview/` — parallel routes (`@area_stats`, `@bar_stats`, etc.) for the analytics dashboard
- `fixtures/` — match and round management
- `notifications/` — push notification management (sends via Supabase edge functions)
- `content/` — podcast/video content management (uploads via Mux)
- `draws/` — prize draw management

UI: shadcn/ui components (Radix UI primitives + Tailwind CSS v4). Components in `src/components/ui/` are auto-generated shadcn — prefer editing feature components over modifying these.

API routes in `src/app/api/` proxy to Supabase or Mux so secrets stay server-side.

## Supabase migration notes

When pushing migrations to a fresh hosted project:
- Triggers using `supabase_functions.http_request` will fail — this Supabase-internal function requires `pg_net` + internal bootstrap. Comment those triggers out in the migration files and recreate them via dashboard after push.
- `storage.prefixes` may not exist on older project versions — `DROP TRIGGER IF EXISTS` statements referencing it will fail. Comment them out.
- Triggers that hardcode the old project URL/service role JWT must be updated to the new project's values after migration.

## Shared `packages/auth`

Exports Supabase `Database` types (`supabase/database.types.ts`) used by both apps. Run `pnpm types` after schema changes to regenerate. Both apps import as `auth/supabase/database.types`.
