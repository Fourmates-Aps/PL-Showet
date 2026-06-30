import { Pressable } from "../Pressable";
import { Text } from "../text/Text";
import { RadioButtonProps, RadioButtonStatus, RadioButtonValue, RadioGroupVariant } from "./types";
import { StyleSheet } from "react-native-unistyles";
import { Row } from "../Row";
import { Icon, IconProps } from "../icon/Icon";
import { core } from "@/theme/color/core";

export const RadioButtonList = <ValueType extends RadioButtonValue, Variant extends RadioGroupVariant.List>({
  title,
  testID,
  // icon,
  status = RadioButtonStatus.Unselected,
  onPress,
  style,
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
      <Row style={styles.row}>
        <Icon {...iconProps} style={styles.bullet} />

        {/* {!!icon && <Icon name={icon} size={5} />} */}

        <Text variant="bold" size={4} align="left" style={styles.text}>
          {title}
        </Text>

        {!!extra && (
          <Text size={4} style={styles.extra} align="right">
            {extra}
          </Text>
        )}
      </Row>
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  bullet: {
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
    borderWidth: 2,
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
  extra: {
    variants: {
      status: {
        [RadioButtonStatus.Selected]: {
          color: theme.color.foreground.primary,
        },
        [RadioButtonStatus.Disabled]: {
          color: theme.color.foreground.disabled,
        },
        [RadioButtonStatus.Unselected]: {
          color: theme.color.foreground.dimmed,
        },
      },
    },
  },
  row: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.core[75],
    paddingHorizontal: theme.spacing.core[75],
    paddingVertical: theme.spacing.core[75],
  },
  text: {
    flex: 1,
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
