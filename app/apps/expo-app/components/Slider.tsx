import { dimension } from "@/theme/dimension";
import RNSlider from "@react-native-assets/slider";
import { SliderProps } from "@react-native-assets/slider/dist/Slider";
import { View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";

const StyledSlider = withUnistyles(RNSlider, (theme) => ({
  minimumTrackTintColor: theme.color.foreground.primary,
  maximumTrackTintColor: theme.color.foreground.disabled,
  thumbTintColor: theme.color.foreground.primary,
}));

export const Slider = ({
  step = 1,
  thumbSize = dimension.core[150],
  ...props
}: Omit<SliderProps, "minimumTrackTintColor" | "maximumTrackTintColor" | "thumbTintColor">) => {
  return (
    <View style={{ marginHorizontal: thumbSize / 2 }}>
      <StyledSlider {...props} step={step} thumbSize={thumbSize} />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {},
}));
