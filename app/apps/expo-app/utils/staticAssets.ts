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
 * Bundling removes the website from the path entirely for these fixed assets.
 *
 * Keep this map in sync when a new static image is referenced on a native screen.
 */
const ASSETS: Record<string, ImageSourcePropType> = {
  "/images/app/become-member-3.jpg": require("../public/images/app/become-member-3.jpg"),
  "/images/app/feat-events.jpg": require("../public/images/app/feat-events.jpg"),
  "/images/app/feat-podcasts.jpg": require("../public/images/app/feat-podcasts.jpg"),
  "/images/app/feat-rejser.jpg": require("../public/images/app/feat-rejser.jpg"),
  "/images/app/feat-shop.jpg": require("../public/images/app/feat-shop.jpg"),
  "/images/hairplant/before-after.jpg": require("../public/images/hairplant/before-after.jpg"),
  "/images/hairplant/fans.jpg": require("../public/images/hairplant/fans.jpg"),
  "/images/hairplant/hairplant-wordmark-olive.png": require("../public/images/hairplant/hairplant-wordmark-olive.png"),
  "/images/hairplant/hairplant-wordmark-white.png": require("../public/images/hairplant/hairplant-wordmark-white.png"),
  "/images/hairplant/hosts-cutout.png": require("../public/images/hairplant/hosts-cutout.png"),
  "/images/hairplant/jerseys-offer.webp": require("../public/images/hairplant/jerseys-offer.webp"),
  "/images/hairplant/jerseys-two.jpg": require("../public/images/hairplant/jerseys-two.jpg"),
  "/images/hairplant/jerseys.png": require("../public/images/hairplant/jerseys.png"),
  "/images/hairplant/stadium.jpg": require("../public/images/hairplant/stadium.jpg"),
  "/images/hairplant/team-hairplant.jpg": require("../public/images/hairplant/team-hairplant.jpg"),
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
