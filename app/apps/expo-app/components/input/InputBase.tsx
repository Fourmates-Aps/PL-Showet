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
import { Gradient } from "../Gradient";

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
        <Gradient.Input style={styles.background} />
        <View style={styles.content}>{children}</View>
      </View>

      {status === "error" && <Error style={styles.error}>{errorMessage}</Error>}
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
  background: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.dimension.borderRadius.medium,
    // borderCurve: "continuous",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    ...StyleSheet.absoluteFillObject,
  },
  inputContainer: {
    height: theme.dimension.core[400],
    boxShadow: theme.shadow.input,
    borderRadius: theme.dimension.borderRadius.medium,
    // boxShadow: `0 3px 8px #BAB0BD44`,

    // borderWidth: 1,
    // borderColor: "#CCBED0",
    // boxShadow: `0 3px 8px #BAB0BD44`,

    // borderRadius: theme.dimension.borderRadius.small,
    // borderWidth: 1,
    // borderBottomWidth: 4,
    // borderColor: "#BDAEC1",

    // borderRadius: theme.dimension.borderRadius.medium,
    // borderWidth: 2,
    // borderBottomWidth: 6,
    // borderColor: "#BDAEC1",

    variants: {
      status: {
        focus: {
          // borderColor: Color["gray-400"],
          // borderWidth: 1.5,
        },
        disabled: {},
        error: {
          // borderColor: Color["red-500"],
        },
        default: {
          // borderColor: Color["gray-600"],
        },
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
