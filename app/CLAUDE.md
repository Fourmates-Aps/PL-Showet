# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

`plshowet` is a pnpm monorepo for a Danish Premier League fantasy/prediction app ("PL-Showet"). It contains a mobile app (Expo/React Native), an admin dashboard (Next.js), Supabase Edge Functions, and shared database types. The backend is entirely Supabase (Postgres + Auth + Storage + Edge Functions + Realtime).

## Monorepo layout

Workspaces are `apps/*` and `packages/*` (see `pnpm-workspace.yaml`). Node `>=18.20.4`, package manager pinned to `pnpm@9.15.0`. `.npmrc` sets `save-exact=true` and `node-linker=hoisted`.

- **`apps/expo-app`** — the main product: an Expo (SDK 54, RN 0.81, New Architecture) app using **expo-router** file-based routing. This is where most feature work happens.
- **`apps/admin`** — Next.js 15 (App Router, Turbopack) admin dashboard. Based on the shadcn-ui dashboard starter; auth via **Clerk**, styling via **Tailwind CSS v4**, feature-based organization under `src/features/*`.
- **`apps/api`** — Supabase Edge Functions (Deno) under `supabase/functions/*` plus the generated DB types/Zod schemas the functions import from `_types/`.
- **`apps/db`** — a one-off `tsx` script for generating seed data (e.g. bulk UUIDs); not a runtime service.
- **`packages/auth`** — despite the name, this is the **shared source of truth for the database schema**. It holds the canonical `supabase/database.types.ts` and generated Zod `database.schemas.ts`, plus transactional email (EJS) templates. Both `expo-app` and `api` import DB types from here (`auth/supabase/database.types`). It exposes an empty JS entry (`src/index.js`) — it is consumed for its types and generated files, not runtime code.
- **`packages/types`** — placeholder workspace.

Run a script in a specific workspace via the root proxy scripts: `pnpm app <script>`, `pnpm admin <script>`, `pnpm api <script>`, `pnpm auth <script>`, `pnpm db <script>` (these are `pnpm --filter <name>` shortcuts).

## Common commands

Root:
- `pnpm lint` — ESLint across the repo (flat config in `eslint.config.js`).
- `pnpm format` — Prettier write across the repo.
- `pnpm make -- packages/<name>` (or `apps/<name>`) — scaffolds a new workspace folder and wires a root proxy script (see `make.sh`).

Local Supabase stack (root):
- `pnpm supabase:start` / `pnpm supabase:stop` — start/stop the local stack. Ports are non-default (API `54521`, DB `54522`, Studio `54523`, Inbucket `54524`); see `supabase/config.toml`. `project_id = "plshowet"`, remote project ref `cbcjdibvxujfpdkqnpsz`.
- `pnpm supabase:db:pull` — pull remote schema into migrations.

Expo app (`pnpm app <script>`, or run from `apps/expo-app`):
- `pnpm app start` — Metro dev server. `pnpm app ios` / `pnpm app android` — build & run on device/simulator.
- `pnpm app prebuild` — `expo prebuild --clean` (required after native dependency changes; the app is **not** Expo Go compatible — it uses custom native modules).
- `pnpm app test` — Jest in watch mode. A single test: `pnpm app test -- <path/pattern> -t "<test name>"`.
- Builds go through **EAS**: `pnpm app build` (production, auto-submit), `build:ios`, `build:android`, `build:dev`. OTA: `pnpm app update:production`. Profiles/channels are in `eas.json` (`development` / `preview` / `production`), selected via the `APP_VARIANT` env var which also switches bundle id and icon (see `app.config.ts`).

Admin (`pnpm admin <script>`): `dev` (Next + Turbopack), `build`, `start`, `lint`, `lint:fix`, `lint:strict` (`--max-warnings=0`).

## Type generation (important)

DB types and Zod schemas are **generated from the live Supabase project**, not hand-written. When the schema changes, regenerate:
- Root: `pnpm types` runs `auth types` then `api types`.
- Each of `auth` and `api` has `supabase:types` (runs `supabase gen types typescript`) and `supabase:schemas` (runs `supazod` to emit Zod schemas). `api` additionally rewrites the schema file's import header for the Deno/`npm:zod` runtime.

Do not hand-edit generated files (`database.types.ts`, `database.schemas.ts`, `*.schemas.d.ts`) — change the DB and regenerate.

## Mobile app conventions

- **Routing**: expo-router. `app/(protected)/*` are authenticated routes (tabs under `(protected)/(tabs)`); `app/auth/*` and `welcome.tsx` are the unauthenticated flow. The app entry is `index.ts` (not `expo-router/entry` directly) so that `./unistyles` is imported and initialized before any component — do not change this ordering.
- **Path alias**: `@/*` maps to the `apps/expo-app` root (`tsconfig.json`).
- **State**: Redux Toolkit (`redux/store.ts`, slices, `redux-persist`) for app state; **TanStack Query** for server data; API call wrappers live in `api/*` and `services/*`.
- **Auth**: helpers in `auth/*` (`useAuth`, email sign-in/up, password recovery) wrapping the Supabase client in `supabase/client.ts`. Supabase URL/key come from `EXPO_PUBLIC_SUPABASE_*` env vars.
- **Styling — react-native-unistyles 3.0**: this is the styling system (config in `unistyles.ts`, theme under `theme/*`). Read `.cursor/rules/react-native-unistyles.mdc` before writing styles. Key rules: use `StyleSheet` from `react-native-unistyles` (not `react-native`); **never spread styles** — merge with array syntax `style={[a, b]}`; access theme inside `StyleSheet.create((theme, rt) => ...)`; for 3rd-party/theme-in-component needs prefer `withUnistyles` over the `useUnistyles` hook (the hook causes re-renders). Requires the New Architecture; the `react-native-unistyles/plugin` babel plugin must detect component files.
- Analytics via Mixpanel (`mixpanel/`, `tracking/`); error tracking via Sentry; subscriptions via RevenueCat (`react-native-purchases`).

## Git & commits

Husky hooks are active: `pre-commit` runs `lint-staged` (Prettier on staged files), `commit-msg` runs commitlint. **Commits must follow Conventional Commits** (`@commitlint/config-conventional`, `commitlint.config.mjs`).
