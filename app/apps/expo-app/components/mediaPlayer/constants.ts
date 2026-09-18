import { dimension } from "@/theme/dimension";
import { page } from "@/theme/spacing/page";
import { Platform } from "react-native";
import { OrientationType } from "react-native-orientation-locker";

/**
 * Height of the collapsed player — the dock. Same 64px the bottom tab bar used
 * to occupy, so the space at the foot of the app reads as it did before.
 */
export const DOCK_HEIGHT = dimension.core[400];

/**
 * The sheet has two stops now: the dock, and the full player.
 *
 * It used to have three, because the collapsed sheet hid *behind* the tab bar
 * and a middle "peek" stop lifted a title strip above it. With the tab bar gone
 * the collapsed stop is the dock itself, so the middle stop has nothing left to
 * do.
 */
export const snapPoint = {
  dock: DOCK_HEIGHT + page.bottom,
  max: dimension.page.height + Platform.select({ android: 30, default: 0 }),
};

/** Total space the dock occupies at the foot of the screen, safe area included. */
export const DOCK_TOTAL_HEIGHT = snapPoint.dock;

export const animationBreakpoints = {
  top: snapPoint.max - 300,
  bottom: snapPoint.max - snapPoint.dock - dimension.core[600],
};

export const landscapeOrientations = [OrientationType["LANDSCAPE-LEFT"], OrientationType["LANDSCAPE-RIGHT"]];
