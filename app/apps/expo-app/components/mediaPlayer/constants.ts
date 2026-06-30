import { dimension } from "@/theme/dimension";
import { spacing } from "@/theme/spacing";
import { navigation } from "@/theme/spacing/navigation";
import { isAndroid } from "@/utils/isIOS";
import { Platform } from "react-native";
import { OrientationType } from "react-native-orientation-locker";

export const snapPoint = {
  min: spacing.navigation.height + navigation.safeAreaInset + dimension.mediaPlayer.snapPointDifference,
  max: dimension.page.height + Platform.select({ android: 30, default: 0 }),
};

export const animationBreakpoints = {
  top: snapPoint.max - 300,
  bottom: snapPoint.max - snapPoint.min - dimension.core[600],
};

export const landscapeOrientations = [OrientationType["LANDSCAPE-LEFT"], OrientationType["LANDSCAPE-RIGHT"]];
