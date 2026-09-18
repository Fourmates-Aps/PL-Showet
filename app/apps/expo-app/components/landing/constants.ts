/**
 * Shared landing-chrome measurements.
 *
 * The web `NavBar.tsx` hardcodes this height in its own stylesheet; it lives here
 * as well so the native screens that have to reserve space for a header they
 * render outside the scroll view can read it without importing a platform
 * variant (which TypeScript resolves differently from Metro).
 */
export const NAVBAR_HEIGHT = 68;

/** Height the site reserves above the hero for the announcement bar. */
export const ANNOUNCEMENT_HEIGHT = 40;
