import { core } from "@/theme/color/core";
import { dimension } from "@/theme/dimension";
import Animated, { useAnimatedStyle, withSpring } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { Pressable } from "../Pressable";
import { Icon } from "../icon/Icon";
import { filled, IconFilled, IconOutline, outline } from "../icon/list";
import { RadioButtonProps, RadioButtonStatus, RadioButtonValue, RadioGroupVariant } from "./types";

export const RadioButtonCheckboxItemWidth = dimension.core[300];
export const RadioButtonCheckboxItemHeight = dimension.core[250];

export const RadioButtonCheckbox = <ValueType extends RadioButtonValue, Variant extends RadioGroupVariant.Checkbox>({
  title,
  testID,
  // icon,
  status = RadioButtonStatus.Unselected,
  onPress,
  style,
  icon,
}: RadioButtonProps<ValueType, Variant>) => {
  styles.useVariants({ status });
  const isSelected = status === RadioButtonStatus.Selected;

  const selectedIconName = icon && icon in filled ? (icon as IconFilled) : null;
  const unselectedIconName = icon && icon in outline ? (icon as IconOutline) : null;

  const selectedIconStyle = useAnimatedStyle(() => {
    return {
      opacity: withSpring(isSelected ? 1 : 0),
    };
  });

  return (
    <Pressable
      onPress={onPress}
      disabled={status === RadioButtonStatus.Disabled}
      style={[styles.pressable, style]}
      opacity={1}
      scale={0.98}
      testID={testID}
      accessibilityLabel={title}
      accessibilityRole="radio"
    >
      {unselectedIconName && <Icon name={unselectedIconName} variant="outline" color="onTertiary" />}

      <Animated.View style={[styles.selectedContainer, selectedIconStyle]}>
        {selectedIconName && <Icon name={selectedIconName} variant="filled" color="onTertiary" />}
      </Animated.View>

      {/* {!!icon && <Icon name={icon} size={5} />} */}
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    // flex: 1,
  },
  pressable: {
    height: RadioButtonCheckboxItemHeight,
    width: RadioButtonCheckboxItemWidth,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.dimension.borderRadius.round,

    variants: {
      status: {
        [RadioButtonStatus.Selected]: {
          backgroundColor: core["purple-100"],
        },
        [RadioButtonStatus.Disabled]: {},
        [RadioButtonStatus.Unselected]: {},
      },
    },
  },
  selectedContainer: {
    position: "absolute",
  },
}));
