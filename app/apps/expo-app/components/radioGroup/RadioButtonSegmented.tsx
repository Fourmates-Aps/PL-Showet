import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Pressable } from "../Pressable";
import { Text } from "../text/Text";
import { RadioButtonProps, RadioButtonStatus, RadioButtonValue, RadioGroupVariant } from "./types";

export const RadioButtonSegmented = <ValueType extends RadioButtonValue, Variant extends RadioGroupVariant.Segmented>({
  title,
  testID,
  status,
  onPress,
  style,
}: RadioButtonProps<ValueType, Variant>) => {
  styles.useVariants({ status });

  return (
    <View style={styles.container}>
      <Pressable
        containerStyle={{ width: "100%" }}
        onPress={onPress}
        disabled={status === RadioButtonStatus.Disabled}
        style={[styles.pressable, style]}
        opacity={1}
        scale={0.98}
        testID={testID}
        accessibilityLabel={title}
        accessibilityRole="radio"
      >
        <Text variant="bold" size={4} align="center" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    textAlign: "center",
    alignItems: "center",
    // borderLeftWidth: 1,
    // borderColor: theme.color.background.radioButtonDefault,
    // Positions the first border outside of parent container to avoid double-thickness on group edges
    // marginLeft: -1,
  },
  pressable: {
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    height: theme.dimension.core[250],
    borderRadius: theme.dimension.borderRadius.round,
    width: "100%",

    _web: {
      height: theme.dimension.core[300],
    },

    variants: {
      status: {
        [RadioButtonStatus.Selected]: {
          backgroundColor: theme.color.background.highlighted,
        },
        [RadioButtonStatus.Disabled]: {
          // color: theme.color.background.radioButtonDisabled,
        },
        [RadioButtonStatus.Unselected]: {
          // backgroundColor: theme.color.background.radioButtonDefault,
        },
      },
    },
  },
  title: {
    width: "100%",
  },
}));
