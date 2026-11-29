import type { ImageSourcePropType } from "react-native";
import { webAsset } from "@/utils/webAsset";

/**
 * App-shipped (static) brand images, BUNDLED via `require()` so they render on
 * iOS/Android without depending on the website being deployed with them.
 *
 * Why this exists: `webAsset()` rewrites a root-relative `/images/...` path to
 * `https://www.plshowet.dk/images/...`. That is correct for admin-editable images
 * (benefit/discount/prize rows), but the site's SPA returns its `index.html` with
 * a 200 for any image path it does NOT actually host — so a static image that was
 * only added to the app's local `public/` (never deployed to the site) comes back
 * as HTML, which React Native's `Image` cannot decode, and the tile renders blank.
 *
 * These assets therefore live in `assets/images/` (bundled, require()'d) — NOT
 * `public/`, which `.easignore` excludes from the native build. The map key is the
 * original `/images/...` path the screens already pass; the value is the bundled
 * copy under `assets/`. Keep both in sync (public/ serves the website, assets/
 * ships in the app) when a new static image is referenced on a native screen.
 */
const ASSETS: Record<string, ImageSourcePropType> = {
  "/images/app/become-member-3.jpg": require("@/assets/images/app/become-member-3.jpg"),
  "/images/app/feat-events.jpg": require("@/assets/images/app/feat-events.jpg"),
  "/images/app/feat-podcasts.jpg": require("@/assets/images/app/feat-podcasts.jpg"),
  "/images/app/feat-rejser.jpg": require("@/assets/images/app/feat-rejser.jpg"),
  "/images/app/feat-shop.jpg": require("@/assets/images/app/feat-shop.jpg"),
  "/images/hairplant/before-after.jpg": require("@/assets/images/hairplant/before-after.jpg"),
  "/images/hairplant/before-after/8.png": require("@/assets/images/hairplant/before-after/8.png"),
  "/images/hairplant/before-after/9.png": require("@/assets/images/hairplant/before-after/9.png"),
  "/images/hairplant/before-after/10.png": require("@/assets/images/hairplant/before-after/10.png"),
  "/images/hairplant/before-after/11.png": require("@/assets/images/hairplant/before-after/11.png"),
  "/images/hairplant/fans.jpg": require("@/assets/images/hairplant/fans.jpg"),
  "/images/hairplant/hairplant-wordmark-olive.png": require("@/assets/images/hairplant/hairplant-wordmark-olive.png"),
  "/images/hairplant/hairplant-wordmark-white.png": require("@/assets/images/hairplant/hairplant-wordmark-white.png"),
  "/images/hairplant/hosts-cutout.png": require("@/assets/images/hairplant/hosts-cutout.png"),
  "/images/hairplant/jerseys-offer.webp": require("@/assets/images/hairplant/jerseys-offer.webp"),
  "/images/hairplant/jerseys-two.jpg": require("@/assets/images/hairplant/jerseys-two.jpg"),
  "/images/hairplant/jerseys.png": require("@/assets/images/hairplant/jerseys.png"),
  "/images/hairplant/stadium.jpg": require("@/assets/images/hairplant/stadium.jpg"),
  "/images/hairplant/team-hairplant.jpg": require("@/assets/images/hairplant/team-hairplant.jpg"),
};

/**
 * Image `source` for a path: a bundled asset when it is a known static image,
 * otherwise a remote `{ uri }` via `webAsset()` (admin-editable or absolute URLs).
 * Drop-in for `{ uri: webAsset(path) }`.
 */
export const imageSource = (path: string | null | undefined): ImageSourcePropType | undefined => {
  if (!path) return undefined;
  const bundled = ASSETS[path];
  if (bundled) return bundled;
  const uri = webAsset(path);
  return uri ? { uri } : undefined;
};
