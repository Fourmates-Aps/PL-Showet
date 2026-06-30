import MaskedView from "@react-native-masked-view/masked-view";
import { BlurView } from "expo-blur";
import { LinearGradient, LinearGradientProps } from "expo-linear-gradient";
import { Platform } from "react-native";
import { StyleSheet } from "react-native-unistyles";
// import { colors, locations } from "../utils/easeGradient";

interface BlurOverlayProps extends Pick<LinearGradientProps, "locations" | "colors" | "style"> {}

export const BlurOverlay = ({ style, colors, locations }: BlurOverlayProps) => {
  const renderMaskElement = () => <LinearGradient locations={locations} colors={colors} style={StyleSheet.absoluteFill} />;
  // const renderMaskElement = () => <View />;

  return (
    <MaskedView maskElement={renderMaskElement()} style={[StyleSheet.absoluteFill, style]}>
      <BlurView intensity={60} tint={Platform.OS === "ios" ? "systemMaterialDark" : "systemMaterialDark"} style={[StyleSheet.absoluteFill]} />
    </MaskedView>
  );
};
