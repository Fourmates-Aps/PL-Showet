import { core } from "@/theme/color/core";
import * as Haptics from "expo-haptics";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { RadioButtonCheckbox } from "./RadioButtonCheckbox";
import { RadioButtonHorizontal } from "./RadioButtonHorizontal";
import { RadioButtonVertical } from "./RadioButtonVertical";
import { RadioButtonProps, RadioButtonStatus, RadioButtonValue, RadioGroupProps, RadioGroupVariant, Variants } from "./types";
import { RadioButtonSegmented } from "./RadioButtonSegmented";
import { RadioButtonList } from "./RadioButtonList";

export const variants: Variants = {
  [RadioGroupVariant.Vertical]: RadioButtonVertical,
  [RadioGroupVariant.Horizontal]: RadioButtonHorizontal,
  [RadioGroupVariant.Checkbox]: RadioButtonCheckbox,
  [RadioGroupVariant.Segmented]: RadioButtonSegmented,
  [RadioGroupVariant.List]: RadioButtonList,
} as const;

export const RadioGroup = <ValueType extends RadioButtonValue, Variant extends RadioGroupVariant>({
  items,
  value: selectedValue,
  onSelect,
  containerStyle,
  variant,
}: RadioGroupProps<ValueType, Variant>) => {
  styles.useVariants({ variant });
  const RadioButton: <ValueType extends string | number>(props: RadioButtonProps<ValueType, Variant>) => React.JSX.Element = variants[variant];

  const handleSelect = (value: ValueType) => {
    if (value === selectedValue) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelect(value);
  };

  // const selectedIndex = items.findIndex((item) => item.value === selectedValue);

  // const checkboxSelectedBackgroundStyle = useAnimatedStyle(() => {
  //   return {
  //     transform: [
  //       {
  //         translateX: withSpring(selectedIndex * RadioButtonCheckboxItemWidth, {
  //           damping: 13,
  //           stiffness: 100,
  //         }),
  //       },
  //     ],
  //   };
  // });

  return (
    <View style={[styles.container, containerStyle]} accessibilityRole="radiogroup">
      {/* {variant === RadioGroupVariant.Checkbox && <Animated.View style={[styles.checkboxSelectedBackground, checkboxSelectedBackgroundStyle]} />} */}

      {items.map(({ value, testID, title, ...props }, index) => {
        const isActive = value === selectedValue;

        return (
          <RadioButton
            key={String(value)}
            title={title}
            value={value}
            onPress={() => handleSelect(value)}
            status={isActive ? RadioButtonStatus.Selected : RadioButtonStatus.Unselected}
            testID={testID || `radioButton${title || index}`}
            {...props}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    variants: {
      variant: {
        [RadioGroupVariant.Vertical]: {
          flexDirection: "column",
          gap: theme.spacing.core[50],
        },
        [RadioGroupVariant.Horizontal]: {
          flexDirection: "row",
          justifyContent: "space-between",
          gap: theme.spacing.core[25],
        },
        [RadioGroupVariant.Checkbox]: {
          flexDirection: "row",
          justifyContent: "flex-start",
          alignSelf: "flex-start",
          // backgroundColor: core["purple-800"],
          backgroundColor: core["purple-200"],
          borderRadius: theme.dimension.borderRadius.round,
          overflow: "hidden",
        },
        [RadioGroupVariant.Segmented]: {
          flexDirection: "row",
          backgroundColor: theme.color.background.secondary,
          borderRadius: theme.dimension.borderRadius.round,
          marginHorizontal: theme.spacing.page.horizontal,
          justifyContent: "space-between",
          overflow: "hidden",
        },
        [RadioGroupVariant.List]: {
          flexDirection: "column",
          gap: theme.spacing.core[50],
          marginHorizontal: theme.spacing.page.horizontal,
        },
      },
    },
  },
  // checkboxSelectedBackground: {
  //   width: RadioButtonCheckboxItemWidth,
  //   height: RadioButtonCheckboxItemHeight,
  //   position: "absolute",
  //   // backgroundColor: core["purple-600"],
  //   backgroundColor: core["purple-100"],
  //   borderRadius: theme.dimension.borderRadius.round,
  // },
}));
