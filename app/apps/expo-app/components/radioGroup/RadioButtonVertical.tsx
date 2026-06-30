import { View } from "react-native";
import { Pressable } from "../Pressable";
import { Text } from "../text/Text";
import { RadioButtonProps, RadioButtonStatus, RadioButtonValue, RadioGroupVariant } from "./types";
import { StyleSheet } from "react-native-unistyles";
import { Row } from "../Row";
import { Icon, IconProps } from "../icon/Icon";

export const RadioButtonVertical = <ValueType extends RadioButtonValue, Variant extends RadioGroupVariant.Vertical>({
  title,
  testID,
  // icon,
  status = RadioButtonStatus.Unselected,
  onPress,
  style,
  description,
  headline,
  extra,
}: RadioButtonProps<ValueType, Variant>) => {
  styles.useVariants({ status });

  const iconProps: IconProps =
    status === RadioButtonStatus.Selected ? { variant: "filled", name: "CircleCheck" } : { variant: "outline", name: "Circle" };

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
      {!!headline && (
        <Text variant="bold" size={4} align="center" style={styles.headline}>
          {headline}
        </Text>
      )}

      <Row style={styles.row}>
        <Icon {...iconProps} style={styles.bullet} />

        <View style={styles.content}>
          <Text variant="bold" size={4}>
            {title}
          </Text>
          {!!description && <Text size={4}>{description}</Text>}
        </View>

        {!!extra && (
          <Text size={6} variant="bold" align="right">
            {extra}
          </Text>
        )}
      </Row>
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  bullet: {
    marginRight: theme.spacing.core[75],

    variants: {
      status: {
        [RadioButtonStatus.Selected]: {
          // backgroundColor: theme.color.background.radioButtonActive,
          // boxShadow: `0 0 0 1px ${theme.color.background.radioButtonActive}`,
        },
        [RadioButtonStatus.Disabled]: {
          // boxShadow: `0 0 0 1px ${theme.color.background.radioButtonDisabled}`,
        },
        [RadioButtonStatus.Unselected]: {
          // backgroundColor: theme.color.background.radioButtonDefault,
          // boxShadow: `0 0 0 1px ${theme.color.background.radioButtonDefault}`,
        },
      },
    },
  },
  pressable: {
    // borderRadius: BorderRadius[2],
    // height: Spacing[9],
    borderWidth: 3,
    borderRadius: theme.dimension.borderRadius.small,

    variants: {
      status: {
        [RadioButtonStatus.Selected]: {
          backgroundColor: theme.color.background.radioButtonActiveContent,
          borderColor: theme.color.background.radioButtonActive,
        },
        [RadioButtonStatus.Disabled]: {
          borderColor: theme.color.background.radioButtonDisabled,
        },
        [RadioButtonStatus.Unselected]: {
          backgroundColor: theme.color.background.radioButtonDefaultContent,
          borderColor: theme.color.background.radioButtonDefault,
        },
      },
    },
  },
  row: {
    alignItems: "center",
    justifyContent: "flex-start",
    gap: theme.spacing.core[25],
    paddingHorizontal: theme.spacing.core[100],
    paddingVertical: theme.spacing.core[75],

    _web: {
      gap: theme.spacing.core[100],
    },
  },
  content: {
    gap: theme.spacing.core[25],
    flexDirection: "column",
    alignItems: "flex-start",
    flex: 1,
  },
  text: {
    variants: {
      status: {
        [RadioButtonStatus.Selected]: {
          color: theme.color.foreground.onPrimaryButton,
          backgroundColor: theme.color.background.radioButtonActive,
        },
        [RadioButtonStatus.Disabled]: {
          color: theme.color.foreground.onDisabled,
          backgroundColor: theme.color.background.radioButtonDisabled,
        },
        [RadioButtonStatus.Unselected]: {
          color: theme.color.foreground.primary,
          backgroundColor: theme.color.background.radioButtonDefault,
        },
      },
    },
  },
  headline: {
    lineHeight: theme.dimension.core[150],
    paddingBottom: 3,
    variants: {
      status: {
        [RadioButtonStatus.Selected]: {
          color: theme.color.foreground.radioButtonHeadlineActive,
          backgroundColor: theme.color.background.radioButtonActive,
        },
        [RadioButtonStatus.Disabled]: {
          color: theme.color.foreground.onDisabled,
          backgroundColor: theme.color.background.radioButtonDisabled,
        },
        [RadioButtonStatus.Unselected]: {
          color: theme.color.foreground.primary,
          backgroundColor: theme.color.background.radioButtonDefault,
        },
      },
    },
  },
}));
