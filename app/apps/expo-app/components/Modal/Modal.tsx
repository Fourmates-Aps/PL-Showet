// import { core } from "@/theme/color/core"; // only used by the old purple-800 sheet colour
import { EnforcePartial } from "@/utils/typings";
import { BottomSheetBackdrop, BottomSheetBackdropProps, BottomSheetScrollView, BottomSheetView } from "@gorhom/bottom-sheet";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { Button, ButtonProps } from "../Button";
import { PressableText } from "../text/PressableText";
import { Text } from "../text/Text";
import { TextProps } from "../text/types";
import { BaseModal, BaseModalProps } from "./BaseModal";
import { PropsWithChildren } from "react";

const renderBackdrop = (props: BottomSheetBackdropProps) => (
  <BottomSheetBackdrop appearsOnIndex={0} disappearsOnIndex={-1} {...props} enableTouchThrough={false} opacity={0.5} />
);

type ButtonOptionalProps = "onPress" | "testID";

export interface ModalProps extends BaseModalProps, ContainerProps {
  title?: string;
  primaryButtonProps?: EnforcePartial<ButtonProps, ButtonOptionalProps>;
  secondaryButtonProps?: EnforcePartial<TextProps, ButtonOptionalProps>;
  isLoading?: boolean;
}

export const Modal = ({ title, primaryButtonProps, secondaryButtonProps, children, testID, onDismiss, scrollable, ...props }: ModalProps) => {
  const { top } = useSafeAreaInsets();

  const onPrimaryButtonPress = primaryButtonProps?.onPress || onDismiss;
  const onSecondaryButtonPress = secondaryButtonProps?.onPress || onDismiss;
  const hasPrimaryButton = !!primaryButtonProps && !!onPrimaryButtonPress;
  const hasSecondaryButton = !!secondaryButtonProps && !!onSecondaryButtonPress;

  return (
    <BaseModal
      backdropComponent={renderBackdrop}
      /* The new theme's raised surface, not the old purple-800. This sheet
         appears over the player and the app shell, both of which now sit on
         near-black — the purple was the last thing still on the old palette.
         `Modal.web.tsx` is untouched, so the site is unaffected. */
      backgroundStyle={{ backgroundColor: "#1C1625" }}
      enableDynamicSizing
      topInset={top}
      onDismiss={onDismiss}
      {...props}
    >
      <Container scrollable={scrollable}>
        <View style={styles.content(hasPrimaryButton || hasSecondaryButton)} testID={testID}>
          <View style={styles.headerContainer}>
            {!!title && (
              <Text variant="bold" style={styles.title} align="center">
                {title}
              </Text>
            )}
          </View>
          {children}
          {hasPrimaryButton && (
            <Button {...primaryButtonProps} onPress={onPrimaryButtonPress} style={[styles.button, primaryButtonProps?.style]} />
          )}
          {hasSecondaryButton && <PressableText align="center" {...secondaryButtonProps} onPress={onSecondaryButtonPress} />}
          {/* {isLoading && <LoadingOverlay />} */}
        </View>
      </Container>
    </BaseModal>
  );
};

interface ContainerProps {
  scrollable?: boolean;
}

const Container = ({ children, scrollable }: PropsWithChildren<ContainerProps>) => {
  if (scrollable) {
    return <BottomSheetScrollView style={styles.container}>{children}</BottomSheetScrollView>;
  }

  return <BottomSheetView style={styles.container}>{children}</BottomSheetView>;
};

const styles = StyleSheet.create((theme) => ({
  container: {
    paddingTop: theme.spacing.modal.paddingTop,
    paddingBottom: theme.spacing.modal.paddingBottom,
    paddingHorizontal: theme.spacing.modal.paddingHorizontal,
  },
  content: (hasButton: boolean) => ({
    maxWidth: theme.dimension.page.maxWidth,
    width: "100%",
    flex: 1,
    alignSelf: "center",
    paddingBottom: hasButton ? 0 : theme.spacing.core[200],
  }),
  background: {
    backgroundColor: "red",
  },
  grabber: {
    width: 38,
    backgroundColor: theme.color.foreground.disabled,
  },
  headerContainer: {
    paddingBottom: theme.spacing.modal.paddingHorizontal,
  },
  title: {
    marginBottom: 0,
  },
  button: {
    marginTop: theme.spacing.modal.paddingHorizontal,
  },
}));
