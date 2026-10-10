import { View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { StyleSheet } from "react-native-unistyles";

/**
 * The ground the expanded player sits on, matching the site exactly:
 *
 *   radial-gradient(120% 80% at 50% 0%, #1D1029 0%, #0D0013 58%)
 *
 * The app used to fill this space with the episode artwork, full-bleed behind a
 * scrim. The site never did — it puts the artwork in the round disc and leaves
 * the ground plain, which is what stops the disc competing with a blown-up copy
 * of itself.
 *
 * SVG rather than `expo-linear-gradient` because this is a radial gradient and
 * that library only draws linear ones. `react-native-svg` is already a
 * dependency, so this costs nothing new.
 */
/* Wrapped in a plain View for `pointerEvents`: this fills the whole player,
   including the dock strip, and a plain View is guaranteed to honour the prop
   where `react-native-svg` forwarding it is not something to rely on. Nothing
   here is interactive, so it must never take a touch. */
export const PlayerBackdrop = () => (
  <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
    <Svg style={StyleSheet.absoluteFillObject} pointerEvents="none">
    <Defs>
      {/* cx/cy/rx/ry map one-to-one onto the CSS "120% 80% at 50% 0%". */}
      <RadialGradient id="playerGround" cx="50%" cy="0%" rx="120%" ry="80%">
        <Stop offset="0" stopColor="#1D1029" />
        <Stop offset="0.58" stopColor="#0D0013" />
        <Stop offset="1" stopColor="#0D0013" />
      </RadialGradient>
    </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#playerGround)" />
    </Svg>
  </View>
);
