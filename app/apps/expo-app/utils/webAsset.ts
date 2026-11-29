import { isWeb } from "@/utils/isIOS";

/**
 * The public site, which is also where the shared image assets live.
 *
 * Already hardcoded in several places (the paywall's default hero, the Fixtures
 * partner logo, the landing page's OG image), so this is the existing convention
 * rather than a new one.
 */
// Canonical host (with www). The bare apex redirects 307 → www, and React
// Native's Image does not reliably follow that redirect for a fresh (uncached)
// asset, so point straight at the final origin or native images silently blank.
export const WEB_ORIGIN = "https://www.plshowet.dk";

/**
 * Resolves an image path that was written for the web build so it also loads on
 * iOS and Android.
 *
 * The landing components — and the admin-managed rows behind them
 * (`membership_benefits.image`, `discount_codes.image`, `prizes.image`) — store
 * root-relative paths like `/images/app/pls-hosts.png`. The browser resolves
 * those against the site origin; React Native's `Image` has no origin to resolve
 * against and silently renders nothing.
 *
 * Rather than duplicating every asset into the native bundle — which would also
 * freeze the admin-editable ones at build time — native points at the same files
 * the website serves. An admin swapping a benefit image therefore updates the app
 * too, without a release.
 *
 * On web this is the identity function, so the markup the site renders is
 * byte-for-byte unchanged.
 */
export const webAsset = (path: string | null | undefined): string | undefined => {
  if (!path) return undefined;
  if (isWeb) return path;

  // Already absolute (Mux thumbnails, ImageKit, an admin-pasted URL) — leave it.
  if (/^(https?:)?\/\//i.test(path)) return path;
  // A native `require()` result has already been resolved by Metro.
  if (!path.startsWith("/")) return path;

  return `${WEB_ORIGIN}${path}`;
};

/** True when the asset is an SVG, which RN's `Image` cannot decode. */
export const isSvg = (path: string | null | undefined) => !!path && path.toLowerCase().endsWith(".svg");
