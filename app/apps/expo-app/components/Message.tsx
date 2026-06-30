import { Text } from "@/components/text/Text";
import { core } from "@/theme/color/core";
import { SwipeToDismiss, SwipeToDismissProps } from "@/components/SwipeToDismiss";
import { StyleProp, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Button, ButtonProps } from "./Button";
import { Icon, IconProps } from "./icon/Icon";
import { Row } from "./Row";

interface MessageProps extends Pick<SwipeToDismissProps, "onClose"> {
  status?: "success" | "error" | "info";
  title?: string;
  children?: string;
  iconProps?: IconProps;
  buttonProps?: ButtonProps;
  style?: StyleProp<ViewStyle>;
  size?: "small" | "medium" | "large";
}

export function Message({ title, children, iconProps, buttonProps, style, size = "medium", status = "info", onClose }: MessageProps) {
  styles.useVariants({ size, status });

  if (size === "small") {
    return (
      <SwipeToDismiss style={[styles.content(size), style]} containerStyle={styles.container} displayCloseButton={false} onClose={onClose}>
        <Row style={styles.row}>
          {title && <Text variant="bold">{title}: </Text>}
          <Text>{children}</Text>
        </Row>
      </SwipeToDismiss>
    );
  }

  return (
    <SwipeToDismiss style={[styles.content(size), style]} containerStyle={styles.container} onClose={onClose}>
      <Row style={styles.row}>
        {iconProps && <Icon size="xs" style={styles.icon} {...iconProps} />}

        {title && (
          <Text variant="bold" style={styles.title}>
            {title}
          </Text>
        )}
      </Row>

      <Text align="center">{children}</Text>

      {buttonProps && <Button size="small" variant="secondary" style={styles.button} {...buttonProps} />}
    </SwipeToDismiss>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    marginTop: theme.spacing.core[100],
    marginBottom: theme.spacing.core[100],
  },
  content: (size: MessageProps["size"]) => ({
    backgroundColor: core["purple-700"],
    marginHorizontal: theme.spacing.page.horizontal,
    paddingHorizontal: theme.spacing.core[200],
    paddingVertical: size === "small" ? theme.spacing.core[100] : theme.spacing.core[150],
    borderRadius: theme.dimension.borderRadius.medium,
    gap: theme.spacing.core[50],

    variants: {
      size: {
        small: {
          paddingVertical: theme.spacing.core[100],
        },
        medium: {
          paddingVertical: theme.spacing.core[150],
        },
        large: {
          paddingVertical: theme.spacing.core[200],
        },
      },
      status: {
        success: {
          backgroundColor: core["orange-700"],
        },
        error: {
          backgroundColor: core["red-700"],
        },
        info: {
          backgroundColor: core["purple-700"],
        },
      },
    },
  }),
  row: {
    justifyContent: "center",
    alignItems: "center",
    gap: theme.spacing.core[25],

    variants: {
      size: {
        small: {
          flexDirection: {
            default: "column",
            xs: "row",
          },
        },
      },
    },
  },
  title: {
    lineHeight: theme.dimension.icon.xs,
  },
  icon: {
    marginRight: theme.spacing.core[50],
  },
  button: {
    marginTop: theme.spacing.core[100],
    marginBottom: 0,
  },
}));
