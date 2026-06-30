import { core } from "@/theme/color/core";
import { isWeb } from "@/utils/isIOS";
import { Platform, View } from "react-native";
import { FullWindowOverlay } from "react-native-screens";
import RNToast, { BaseToastProps, ToastProps as RNToastProps } from "react-native-toast-message";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "./text/Text";

interface ToastProps extends BaseToastProps {
  status: "success" | "error" | "info";
}

const BaseToast = ({ status, text1, text2: _text2 }: ToastProps) => {
  styles.useVariants({ status });

  return (
    <View style={styles.container}>
      <View style={styles.toast}>
        {/* <Icon {...typeIcon[status]} style={styles.icon} /> */}
        {/* {status === "info" && <Avatar image={"https://plshowet.dk/images/app/daniel.jpg"} style={styles.avatar} size="l" />} */}
        <Text style={styles.text}>{text1}</Text>
      </View>
    </View>
  );
};

export const toastConfig = {
  success: (props: BaseToastProps) => <BaseToast status="success" {...props} />,
  error: (props: BaseToastProps) => <BaseToast status="error" {...props} />,
  info: (props: BaseToastProps) => <BaseToast status="info" {...props} />,
};

export interface ShowToastProps extends Omit<RNToastProps, "type"> {
  text: string;
  status?: ToastProps["status"];
  delay?: number;
}

export const showToast = ({ text, status = "error", delay = 0, ...props }: ShowToastProps) =>
  setTimeout(() => {
    if (isWeb && status === "error") {
      alert(text);
      return;
    }

    RNToast.show({ text1: text, type: status, ...props });

    // appLogger.info("[Toast]:", text, { status, props });
  }, delay);

export const dismissToast = () => RNToast.hide();

export const Toast = () =>
  Platform.select({
    ios: (
      <FullWindowOverlay>
        <RNToast position="top" config={toastConfig} />
      </FullWindowOverlay>
    ),
    default: <RNToast position="top" config={toastConfig} />,
  });

const styles = StyleSheet.create((theme) => ({
  container: {
    top: theme.spacing.core[50],
    width: "100%",
    paddingHorizontal: theme.spacing.page.horizontal,

    _web: {
      maxWidth: theme.dimension.page.maxWidth,
    },
  },
  toast: {
    backgroundColor: "#fff",
    paddingTop: theme.spacing.core[150],
    paddingBottom: theme.spacing.core[150],
    borderRadius: theme.dimension.borderRadius.small,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.spacing.core[100],

    variants: {
      status: {
        success: {
          borderLeftWidth: 4,
          borderLeftColor: "#028849",
        },
        error: {
          borderLeftWidth: 4,
          borderLeftColor: core["red-500"],
        },
        info: {
          borderLeftWidth: 4,
          borderLeftColor: core["neutral-500"],
        },
      },
    },
  },
  icon: {
    marginRight: theme.spacing.core[50],
  },
  text: {
    flex: 1,
    color: core["neutral-800"],
  },
  avatar: {
    marginRight: theme.spacing.core[100],
    // marginLeft: -theme.spacing.page.horizontal / 2,
    // position: "absolute",
    // top: -theme.dimension.avatar.l / 2,
    // left: theme.spacing.core[100],
  },
}));
