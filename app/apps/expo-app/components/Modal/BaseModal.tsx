import { motion } from "@/theme/motion";
import { BottomSheetModal, BottomSheetModalProps, useBottomSheetTimingConfigs } from "@gorhom/bottom-sheet";
import { BottomSheetViewProps } from "@gorhom/bottom-sheet/lib/typescript/components/bottomSheetView/types";
import { Ref } from "react";
import { StyleSheet } from "react-native-unistyles";
import { Container } from "./Container";

const BOTTOM_SHEET_TIMING_CONFIGS = {
  duration: motion.duration.modal.inOut,
  easing: motion.easing.modal.inOut,
};

export interface BaseModalProps
  extends Omit<BottomSheetModalProps, "children" | "onDismiss">,
    Partial<Pick<BottomSheetViewProps, "children" | "testID">> {
  onDismiss?: () => void | Promise<void>;
  ref?: Ref<BottomSheetModal>;
  /**
   * [iOS only] Disable full window overlay on iOS. Default is false.
   */
  disableFullWindowOverlay?: boolean;
}

export const BaseModal = ({
  // secondaryButtonProps,
  onDismiss,
  children,
  // isLoading = false,
  disableFullWindowOverlay = false,
  ref,
  ...props
}: BaseModalProps) => {
  const isDismissable = !!onDismiss;
  const grabberStyle: BottomSheetModalProps["handleIndicatorStyle"] = isDismissable ? styles.grabber : { display: "none" };

  const animationConfigs = useBottomSheetTimingConfigs(BOTTOM_SHEET_TIMING_CONFIGS);

  return (
    <BottomSheetModal
      ref={ref}
      index={0}
      animationConfigs={animationConfigs}
      backgroundStyle={styles.background}
      handleIndicatorStyle={grabberStyle}
      overDragResistanceFactor={isDismissable ? 2 : 0}
      enablePanDownToClose={isDismissable}
      onDismiss={onDismiss}
      containerComponent={!disableFullWindowOverlay ? Container : undefined}
      {...props}
    >
      {children}
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create((theme) => ({
  background: {
    backgroundColor: theme.color.background.elevated,
  },
  grabber: {
    width: 38,
    backgroundColor: theme.color.foreground.disabled,
  },
}));
