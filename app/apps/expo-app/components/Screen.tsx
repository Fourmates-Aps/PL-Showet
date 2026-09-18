import { dimension } from "@/theme/dimension";
import { extractBottomOverlayFromChildren } from "@/utils/extractBottomOverlayFromChildren";
import { isWeb } from "@/utils/isIOS";
import React from "react";
import { ScrollView, StyleProp, View, ViewStyle } from "react-native";
import { KeyboardAwareScrollView, KeyboardAwareScrollViewProps } from "react-native-keyboard-controller";
import { StyleSheet, UnistylesVariants } from "react-native-unistyles";

type Variant = UnistylesVariants<typeof styles>;

type ScreenProps = KeyboardAwareScrollViewProps & {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  extraScrollHeight?: number;
  ref?: React.Ref<ScrollView>;
  webHasMaxWidth?: boolean;

  /**
   * Overrides the page ground. Defaults to the app background, so every existing
   * caller renders exactly as before; pass one only on a screen that sits on a
   * different ground (the auth funnel puts its own gradient behind this).
   */
  backgroundColor?: string;

  /** If true, the screen will have a centered content */
  center?: boolean;
} & Variant;

/**
 * Flexible wrapper component to be used as the base for all screens
 * Automagically adds proper spacing if first component is a Heading
 */
export const Screen: React.FC<ScreenProps> = ({
  style,
  backgroundColor,
  scrollEnabled = true,
  contentContainerStyle,
  children,
  center,
  variant = "screen",
  webHasMaxWidth = false,
  ref,
  ...props
}) => {
  styles.useVariants({ variant });

  const { BottomOverlay, childrenWithoutBottomOverlay, hasBottomOverlay } = extractBottomOverlayFromChildren(children);

  if (!scrollEnabled) {
    return (
      <>
        <View style={[styles.container(webHasMaxWidth), !!backgroundColor && { backgroundColor }]}>
          <View style={[styles.contentContainer({ center }), { flex: 1 }, contentContainerStyle]} {...props}>
            {childrenWithoutBottomOverlay}
          </View>
          {isWeb && BottomOverlay}
        </View>
        {!isWeb && BottomOverlay}
      </>
    );
  }

  return (
    <View style={[styles.container(webHasMaxWidth), !!backgroundColor && { backgroundColor }]}>
      <KeyboardAwareScrollView
        ref={ref as any}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
        // keyboardOpeningTime={0}
        contentContainerStyle={[styles.contentContainer({ center }), contentContainerStyle]}
        style={style}
        // keyboardDismissMode="on-drag"
        bottomOffset={hasBottomOverlay ? dimension.bottomOverlay.minHeight + 50 : 50}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentInset={{ bottom: dimension.core[100] }}
        {...props}
      >
        <>{childrenWithoutBottomOverlay}</>
      </KeyboardAwareScrollView>
      {BottomOverlay}
    </View>
  );
};

Screen.displayName = "Screen";

const styles = StyleSheet.create((theme) => ({
  contentContainer: ({ center }: { center?: boolean }) => ({
    justifyContent: center ? "center" : "flex-start",
    paddingBottom: center ? dimension.bottomOverlay.minHeight : 0,
    flex: center ? 1 : undefined,
    // paddingHorizontal: theme.spacing.page.paddingHorizontal,

    _web: {
      paddingBottom: center ? dimension.bottomOverlay.minHeight + 20 : 20,
    },

    variants: {
      variant: {
        modal: {
          paddingTop: theme.spacing.page.top,
          paddingHorizontal: theme.spacing.page.horizontal,
        },
        bare: {
          paddingTop: 0,
          paddingHorizontal: 0,

          _web: {
            paddingTop: theme.spacing.page.top,
          },
        },
        screen: {
          paddingTop: theme.spacing.page.top + theme.spacing.page.insets.top,
          paddingHorizontal: theme.spacing.page.horizontal,
        },
      },
    },
  }),
  container: (webHasMaxWidth: boolean) => ({
    flex: 1,
    backgroundColor: theme.color.background.primary,
    flexDirection: "column",

    _web: {
      maxWidth: webHasMaxWidth ? theme.dimension.page.maxWidth : undefined,
      marginHorizontal: "auto",
      width: "100%",
    },
  }),
}));
