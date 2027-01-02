/**
 * Colours of the Fixtures section, app and website.
 *
 * Fixtures wears its sponsor's look. Since January 2027 that is Hairplant, with
 * the same dark green and light olive as the partner page (app/hairplant). It
 * used to be copied into every screen; with one file, the next sponsor change is
 * one edit here plus the logo on the Fixtures front page.
 *
 * `GOLD` is the accent. The name matches the partner page, which calls its olive
 * the same. Medals keep their real gold, silver and bronze.
 */
export const DARK = "#0E0A16";
export const PANEL = "#1E3233";
/** Darker than a panel: behind product photos and in dropdown menus. */
export const WELL = "#152526";
export const GOLD = "#DADC9D";
export const CLOUD = "#FAF9FB";
export const GRAY = "#A5B3AD";
export const GREEN = "#4ADE80";
export const RED = "#F87171";

/** The accent at a given opacity, for tints and borders. */
export const gold = (alpha: number) => `rgba(218,220,157,${alpha})`;

export const BORDER = gold(0.18);
export const GOLD_SOFT = gold(0.12);
