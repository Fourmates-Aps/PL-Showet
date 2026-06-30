import { spacing } from "@/theme/spacing";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUnistyles } from "react-native-unistyles";

const h = spacing.navigation.height;
const w = spacing.navigation.playButton.width;
const x = w - spacing.navigation.playButton.insetWidth;

const gradient = {
  start: {
    x: h * 0.07,
    y: h * 0.15,
  },
  end: {
    x: h * 0.97,
    y: h * 0.8,
  },
};

const PlayButtonBackgroundPath = withUnistyles(Path, (theme) => ({
  fill: theme.color.background.mediaPlayer,
}));

export const TabBarPlayButtonBackground = () => {
  return (
    <View pointerEvents="none">
      <Svg viewBox={`0 0 ${w} ${h}`} style={{ width: w, height: h }}>
        {/* <G clipPath="url(#shape)">
          <Path fill="url(#gradient)" fillOpacity={backgroundOpacity} d={`M0 0L0 ${h}L${h} ${h}L${h} 0`} />
        </G> */}
        {/* <Defs> */}
        {/* <LinearGradient
            id="gradient"
            x1={gradient.start.x}
            y1={gradient.start.y}
            x2={gradient.end.x}
            y2={gradient.end.y}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopOpacity={0.4} stopColor={color.core["neutral-500"]} />
            <Stop offset="1" stopOpacity={1} stopColor={color.core["neutral-700"]} />
          </LinearGradient> */}
        {/* <ClipPath id="shape"> */}
        <PlayButtonBackgroundPath d={`M0 0L${w} 0L${x} ${h}L0 ${h}L0 0`} />
        {/* </ClipPath> */}
        {/* </Defs> */}
      </Svg>
    </View>
  );
};
