// Public entry point for the Fixtures Stats data. The real work lives in the
// server-only module `fixtures-stats-data.ts`; the server component calls this
// directly (no HTTP self-call → no SSRF). Type-only re-exports stay safe for
// client components (e.g. the chart) because they are erased at build time.
export type { FixturesStatsResponse, FixturesRoundStat } from './fixtures-stats-data';
export { computeFixturesStats as getFixturesStats } from './fixtures-stats-data';
