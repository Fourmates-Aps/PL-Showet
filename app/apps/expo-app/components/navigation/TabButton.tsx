import * as Haptics from "expo-haptics";
import { Pressable, StyleProp, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import { Icon, IconFilledProps, IconOutlineProps } from "../icon/Icon";
import { IconFilled, IconOutline } from "../icon/list";
import { ReactNode } from "react";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable as any);

type TabButtonProps = {
  style: StyleProp<ViewStyle>;
  name: IconOutline;
  activeName: IconFilled;
  isFocused?: boolean;
  children?: ReactNode;
  onPressIn?: () => void;
};

export const TabButton = ({ style, name, activeName, isFocused, ...props }: TabButtonProps) => {
  const handlePressIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const componentProps = {
    active: {
      name: activeName,
      variant: "filled",
    } as IconFilledProps,
    inactive: {
      name: name,
      variant: "outline",
    } as IconOutlineProps,
  };

  return (
    <AnimatedPressable onPressIn={handlePressIn} style={style} {...(props as any)}>
      <Icon {...componentProps[isFocused ? "active" : "inactive"]} />
    </AnimatedPressable>
  );
};
