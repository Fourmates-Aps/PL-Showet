import AnimatedRollingNumber from "react-native-animated-rolling-numbers";
import { Easing } from "react-native-reanimated";
import { styles } from "./styles";
import { TextProps } from "./types";

type AnimatedNumberProps = TextProps & {
  value: number;
  shouldAnimate?: boolean;
};

export const AnimatedNumber = ({ value, size, color, align, variant, shouldAnimate = true }: AnimatedNumberProps) => {
  styles.useVariants({ variant });

  const baseStyle = styles.text({ size, color, align });

  return (
    <AnimatedRollingNumber
      value={value}
      locale="da-DK"
      textStyle={baseStyle}
      spinningAnimationConfig={{ duration: shouldAnimate ? 200 : 0, easing: Easing.out(Easing.ease) }}
    />
  );
};
