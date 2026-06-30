import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Pressable } from "../Pressable";
import { Text } from "../text/Text";
import { RadioButtonProps, RadioButtonStatus, RadioButtonValue, RadioGroupVariant } from "./types";

export const RadioButtonHorizontal = <ValueType extends RadioButtonValue, Variant extends RadioGroupVariant.Horizontal>({
  title,
  testID,
  // icon,
  status,
  onPress,
  style,
  description,
}: RadioButtonProps<ValueType, Variant>) => {
  styles.useVariants({ status });

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onPress}
        disabled={status === RadioButtonStatus.Disabled}
        style={[styles.pressable, style]}
        opacity={1}
        scale={0.9}
        testID={testID}
        accessibilityLabel={title}
        accessibilityRole="radio"
      >
        {/* {!!icon && <Icon name={icon} size={5} />} */}
        <Text variant="bold" size={4} align="center" style={styles.title}>
          {title}
        </Text>

        <Text>{description}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
  },
  pressable: {
    // borderRadius: BorderRadius[2],
    // height: Spacing[9],
    alignItems: "center",
    justifyContent: "center",
    height: theme.dimension.core[400],
    borderWidth: 2,
    borderRadius: theme.dimension.borderRadius.small,

    variants: {
      status: {
        [RadioButtonStatus.Selected]: {
          borderColor: theme.color.background.radioButtonActive,
        },
        [RadioButtonStatus.Disabled]: {
          borderColor: theme.color.background.radioButtonDisabled,
        },
        [RadioButtonStatus.Unselected]: {
          borderColor: theme.color.background.radioButtonDefault,
        },
      },
    },
  },
  title: {
    // marginTop: Spacing[1],
    // marginHorizontal: -Spacing[2],
  },
}));
