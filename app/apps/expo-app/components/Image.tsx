import { withUnistyles } from "react-native-unistyles";
import { Image as ExpoImage } from "expo-image";
import { isWeb } from "@/utils/isIOS";

export const Image = isWeb ? withUnistyles(ExpoImage) : ExpoImage;
