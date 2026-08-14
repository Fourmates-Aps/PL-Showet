/**
 * Native no-op. The stale-cache reload check only applies to the web SPA — see
 * `useBuildVersionReload.web.ts`. Native apps ship versioned binaries + OTA
 * updates, so there's nothing to reload here.
 */
export const useBuildVersionReload = () => {};
