import React from "react";
import { View } from "react-native";
// import { BorderRadius } from "../BorderRadius";
// import { Color } from "../Color";
// import { Icon } from "./Icon/Icon";
// import { IIconSize, IconSize } from "../IconSize";
// import { Spacing } from "../Spacing";
import { Error } from "../Error";
import { Text } from "../text/Text";
import { InputBaseProps } from "./types";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";
import { Row } from "../Row";

// const ICON_SIZE: IIconSize = 3;

type Status = UnistylesVariants<typeof styles>["status"];

const getStatus = ({ disabled, focused, errorMessage }: InputBaseProps): Status => {
  if (disabled) return "disabled";
  if (focused) return "focus";
  if (errorMessage) return "error";
  return undefined;
};

export const InputBase: React.FC<InputBaseProps> = ({
  children,
  errorMessage,
  footer,
  style,
  contentStyle,
  label,
  required = false,
  disabled = false,
  focused = false,
  ...props
}) => {
  const status = getStatus({ disabled, focused, errorMessage });
  styles.useVariants({ status });

  return (
    <View style={[styles.container, style]} {...props}>
      {label && (
        <Row style={styles.labelContainer}>
          <Text variant="bold" style={styles.label} color="primary">
            {label}
          </Text>
          {!required && <Text style={styles.label}>(valgfri)</Text>}
        </Row>
      )}

      <View style={[styles.inputContainer, contentStyle]}>
        <View style={styles.content}>{children}</View>
      </View>

      {status === "error" && <Error style={styles.error}>{errorMessage}</Error>}

      {footer}
    </View>
  );
};

// const MARGIN = Spacing[2];

const styles = StyleSheet.create((theme) => ({
  container: {
    marginBottom: theme.spacing.core[100],
  },
  labelContainer: {
    marginVertical: theme.spacing.form.label.marginVertical,
  },
  label: {
    marginRight: theme.spacing.core[25],
    fontSize: theme.font.size[4],
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    ...StyleSheet.absoluteFillObject,
  },
  /* A tonal "glass" field that lives on the app's purple surface: a faint light
     fill over a hairline border, rather than the old raised light-grey chip.
     Focus lifts the fill and draws a gold ring; errors draw a red one. */
  inputContainer: {
    height: theme.dimension.core[400],
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(246,236,249,0.14)",

    variants: {
      status: {
        focus: {
          backgroundColor: "rgba(255,255,255,0.08)",
          borderColor: theme.color.foreground.secondary,
          boxShadow: `0 0 0 3px ${theme.color.foreground.secondary}33`,
        },
        disabled: {
          opacity: 0.5,
        },
        error: {
          borderColor: theme.color.foreground.attention,
          boxShadow: `0 0 0 3px ${theme.color.foreground.attention}26`,
        },
        default: {},
      },
    },
  },
  error: {
    marginTop: theme.spacing.form.label.marginVertical,
  },
}));

// export const formStyles = StyleSheet.create((style) => ({
//   input: {
//     flexGrow: 1,
//     flexBasis: 1,
//     height: "100%",
//     color: Color["gray-200"],
//     justifyContent: "center",
//     fontSize: FontSize[4],
//     fontFamily: FontFamily.regular,
//   },
//   iconContainer: {
//     width: 20,
//     marginLeft: Spacing[2],
//     justifyContent: "center",
//   },
//   placeholder: {
//     color: Color[inputPlaceholderColor],
//   },
// }));
