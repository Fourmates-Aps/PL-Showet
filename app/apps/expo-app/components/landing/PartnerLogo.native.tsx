import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- landing chrome styles RN primitives directly.
import { Image, Text } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { SvgUri } from "react-native-svg";
import { isSvg, webAsset } from "@/utils/webAsset";

/**
 * One logo in a partner strip, for the native marketing pages.
 *
 * Native-only, so it is imported by its exact filename (`PartnerLogo.native`) —
 * there is no base `.tsx` for TypeScript to resolve, and nothing on the web
 * should reach it.
 *
 * Two things a browser handles that React Native does not:
 *   • SVG. Telmore's wordmark is the one vector in the strip; `Image` cannot
 *     decode it, so it is drawn with `react-native-svg`.
 *   • A broken source. The web strip falls back to a text wordmark for a partner
 *     with no logo file; the same fallback covers a fetch that fails here.
 */
export const PartnerLogo = ({ name, logo, width, height }: { name: string; logo?: string; width?: number; height?: number }) => {
  const [failed, setFailed] = useState(false);
  const uri = webAsset(logo);

  if (!uri || failed) return <Text style={styles.name}>{name}</Text>;

  if (isSvg(logo)) {
    return <SvgUri uri={uri} width={width} height={height} onError={() => setFailed(true)} />;
  }

  return <Image source={{ uri }} style={{ width, height }} resizeMode="contain" onError={() => setFailed(true)} />;
};

const styles = StyleSheet.create({
  name: {
    fontFamily: "InterSemiBold",
    fontSize: 18,
    color: "rgba(250,249,251,0.75)",
    letterSpacing: 0.3,
  },
});
