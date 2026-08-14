import { icon as getIconSize, IconSize } from "@/theme/dimension/icon";
import { font } from "@/theme/font";
import { motion } from "@/theme/motion";
import { useLazyEffect } from "@/utils/useLazyEffect";
import { ActivityIndicator, StyleProp, View, ViewStyle } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { StyleSheet, UnistylesVariants, useUnistyles, withUnistyles } from "react-native-unistyles";
import { Gradient } from "./Gradient";
import { Pressable, PressableProps } from "./Pressable";
import { Icon, IconProps } from "./icon/Icon";
import { PressableEvent } from "react-native-gesture-handler/lib/typescript/components/Pressable/PressableProps";
import * as Haptics from "expo-haptics";

type Variant = UnistylesVariants<typeof styles>;

type ButtonVariant = "primary" | "secondary" | "tertiary" | "gold";

export type ButtonProps = Pick<PressableProps, "onPress" | "disabled"> & {
  style?: StyleProp<ViewStyle>;
  loading?: boolean;
  children?: React.ReactNode;
  variant?: ButtonVariant;
  disabled?: boolean;
  testID?: string;
  iconProps?: IconProps & { hidden?: boolean };
} & Variant;

const animationConfig = {
  duration: motion.core.duration[600],
};

export const PrimaryLoading = withUnistyles(ActivityIndicator, (theme) => ({
  color: theme.color.foreground.onPrimaryButton,
  size: "small",
}));

export const SecondaryLoading = withUnistyles(ActivityIndicator, (theme) => ({
  color: theme.color.foreground.onSecondaryButton,
  size: "small",
}));

export const GoldLoading = withUnistyles(ActivityIndicator, (theme) => ({
  color: theme.color.foreground.onAccent,
  size: "small",
}));

export const Button = ({
  style,
  variant = "primary",
  size,
  testID = "submitButton",
  disabled = false,
  loading,
  children,
  iconProps: icon,
  onPress,
  ...props
}: ButtonProps) => {
  const { hidden: iconHidden, ...iconProps }: ButtonProps["iconProps"] = {
    name: "ArrowRight",
    variant: "outline",
    size: size === "small" ? "xs" : "s",
    color: disabled ? "disabled" : variant === "secondary" ? "onSecondaryButton" : variant === "gold" ? "onAccent" : "onPrimaryButton",
    strokeWidth: 2.2,
    ...icon,
  };

  const {
    theme: {
      color: { foreground },
    },
  } = useUnistyles();

  styles.useVariants({ size });

  const animatableTextStyles: Record<ButtonVariant, [string, string]> = {
    primary: [foreground.onDisabled, foreground.onPrimaryButton],
    secondary: [foreground.onDisabled, foreground.onSecondaryButton],
    tertiary: [foreground.disabled, foreground.primary],
    gold: [foreground.onDisabled, foreground.onAccent],
  };

  const animatedDisabledOpacity = useSharedValue(disabled ? 0 : 1);
  const animatedLoadingIconOpacity = useSharedValue(!loading ? 0 : 1);
  const animatedIconOpacity = useDerivedValue(() => {
    return 1 - animatedLoadingIconOpacity.value;
  });

  const isPressDisabled = disabled || loading;
  // const isDisplayingAlternativeContent = !!loading || shouldDisplayCooldownBar;

  // const containerAnimatedValue = useSharedValue(isVisuallyDisabled ? 0 : 1);
  // const textColorAnimatedValue = useSharedValue(isVisuallyDisabled ? 0 : 1);
  // const textOpacityAnimatedValue = useSharedValue(isDisplayingAlternativeContent ? 0 : 1);

  // // If the button is only passed an icon, then it's automatically rounded
  // const isRounded = !children && icon;
  // const containerSizeStyle = !children && icon ? styles.round : sizeVariants[size];

  // const containerStyle = useAnimatedStyle(
  //   () => ({
  //     backgroundColor: interpolateColor(containerAnimatedValue.value, [0, 1], [disabledBackgroundColor, enabledBackgroundColor]),
  //     borderColor: interpolateColor(containerAnimatedValue.value, [0, 1], [disabledBorderColor, enabledBorderColor]),
  //   }),
  //   [containerAnimatedValue],
  // );

  // const textStyle = useAnimatedStyle(
  //   () => ({
  //     color: interpolateColor(textColorAnimatedValue.value, [0, 1], [Color[disabledTextColor], Color[enabledTextColor]]),
  //     opacity: interpolate(textOpacityAnimatedValue.value, [0, 1], [0, 1]),
  //   }),
  //   [textColorAnimatedValue, textOpacityAnimatedValue],
  // );

  // useEffect(() => {
  //   const containerValue = isVisuallyDisabled ? 0 : 1;
  //   const textColorValue = isVisuallyDisabled ? 0 : 1;
  //   const textOpacityValue = isDisplayingAlternativeContent ? 0 : 1;

  //   /* Reduce color flickering */
  //   if (!didRenderRef.current) {
  //     containerAnimatedValue.value = containerValue;
  //     textColorAnimatedValue.value = textColorValue;
  //     textOpacityAnimatedValue.value = textOpacityValue;

  //     didRenderRef.current = true;
  //     return;
  //   }

  //   const textDelay = !loading
  //     ? TEXT_DELAY_AFTER_LOADING
  //     : enabledBackgroundColor === "transparent"
  //       ? TEXT_DELAY_AFTER_COOLDOWN
  //       : TEXT_DELAY_DEFAULT;

  //   containerAnimatedValue.value = withTiming(containerValue, animationConfig);
  //   textColorAnimatedValue.value = withTiming(textColorValue, animationConfig);
  //   textOpacityAnimatedValue.value = withDelay(textDelay, withTiming(textOpacityValue, animationConfig));
  // }, [isDisplayingAlternativeContent, isVisuallyDisabled, loading]);

  const accessibilityState = {
    disabled,
    busy: loading,
  };

  const handlePress = (e: PressableEvent) => {
    if (disabled || loading) return;

    onPress?.(e);
  };

  const handlePressIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  };

  useLazyEffect(() => {
    animatedDisabledOpacity.value = withTiming(disabled ? 0 : 1, animationConfig);
  }, [disabled]);

  useLazyEffect(() => {
    animatedLoadingIconOpacity.value = withTiming(!loading ? 0 : 1, animationConfig);
  }, [loading]);

  // useLazyEffect(() => {

  // }, [loading]);

  // const animatedContainerStyle = useAnimatedStyle(() => {
  //   if (variant === "tertiary") {
  //     return {
  //       boxShadow: "none",
  //     };
  //   }

  //   const dark = interpolateColor(
  //     animatedDisabledOpacity.value,
  //     [0, 1],
  //     [`${background.buttonDisabledBottom}55`, `${background.buttonPrimaryBottom}55`],
  //   );

  //   const darker = interpolateColor(
  //     animatedDisabledOpacity.value,
  //     [0, 1],
  //     [`${background.buttonDisabledShadow}55`, `${background.buttonPrimaryShadow}55`],
  //   );

  //   return {
  //     boxShadow: `0 1px 0px 0 rgba(0, 0, 0, 0.05), 0 1px 3px 0 ${darker}, 0 4px 8px 0 ${dark}`,
  //   };
  // });

  const animatedTextStyle = useAnimatedStyle(() => {
    const color = interpolateColor(animatedDisabledOpacity.value, [0, 1], animatableTextStyles[variant]);

    return { color, fill: color };
  });

  return (
    <Pressable
      disabled={isPressDisabled}
      scale={0.96}
      accessibilityState={accessibilityState}
      accessibilityRole="button"
      onPress={handlePress}
      onTouchStart={handlePressIn}
      {...props}
    >
      <Animated.View testID={testID} style={[styles.container, style]}>
        {/* <AnimatePresence exitBeforeEnter>
          {!!loading && !shouldDisplayCooldownBar && <Loading size="s" color={Color[enabledTextColor]} style={styles.overlay} />}
        </AnimatePresence> */}
        {variant !== "tertiary" && <Gradient.ButtonDisabled style={styles.background} />}

        {variant === "primary" && (
          <Animated.View style={[styles.background, { opacity: animatedDisabledOpacity }]}>
            <Gradient.ButtonPrimary style={styles.background} />
          </Animated.View>
        )}

        {variant === "secondary" && (
          <Animated.View style={[styles.background, { opacity: animatedDisabledOpacity }]}>
            <Gradient.ButtonSecondary style={styles.background} />
          </Animated.View>
        )}

        {variant === "gold" && <Animated.View style={[styles.background, styles.goldBackground, { opacity: animatedDisabledOpacity }]} />}

        <View style={styles.content}>
          {!!children && (
            <Animated.Text style={[styles.text, animatedTextStyle]} maxFontSizeMultiplier={font.multiplier.heading}>
              {children}
            </Animated.Text>
          )}

          {!iconHidden && (
            <View style={[styles.iconContainer(iconProps.size!), { display: disabled ? "none" : "flex" }]}>
              <Animated.View style={[styles.icon, { opacity: animatedIconOpacity }]}>{iconProps.name && <Icon {...iconProps} />}</Animated.View>

              <Animated.View style={[styles.icon, { opacity: animatedLoadingIconOpacity }]}>
                {variant === "gold" ? <GoldLoading /> : variant === "primary" ? <PrimaryLoading /> : <SecondaryLoading />}
              </Animated.View>
            </View>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    alignSelf: "center",
    width: "auto",
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "transparent",
    marginBottom: theme.spacing.core[50],
    borderRadius: theme.dimension.borderRadius.round,
    // borderCurve: "continuous",
    // marginTop: theme.spacing.core[200],

    variants: {
      size: {
        small: {
          minWidth: "auto",
          maxWidth: "auto",
        },
        default: {
          minWidth: "70%",
          maxWidth: "100%",

          _web: {
            maxWidth: theme.dimension.page.maxWidth,
          },
        },
      },
    },
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.dimension.borderRadius.round,
    // borderCurve: "continuous",
  },
  // Solid platform gold (matches the landing / priser CTAs), for the auth flow.
  goldBackground: {
    backgroundColor: "#D0AE55",
  },
  text: {
    fontFamily: theme.font.family.Anton,
    fontSize: theme.font.size[6],
    textTransform: "uppercase",
    letterSpacing: 0.5,
    textAlign: "center",

    variants: {
      size: {
        small: {
          fontSize: theme.font.size[5],
        },
        default: {
          fontSize: theme.font.size[6],
        },
      },
    },
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    // width: "100%",
    borderCurve: "continuous",
    paddingHorizontal: theme.spacing.core[250],

    variants: {
      size: {
        small: {
          height: theme.dimension.core[300],
          paddingHorizontal: theme.spacing.core[200],
        },
        default: {
          paddingHorizontal: theme.spacing.core[250],
          height: theme.dimension.button.height,
        },
      },
    },
  },
  // round: {
  //   borderRadius: Number.MAX_SAFE_INTEGER,
  //   alignItems: "center",
  //   justifyContent: "center",
  //   overflow: "hidden",
  //   // paddingHorizontal: 0,
  //   // paddingVertical: 0,
  //   marginTop: 0,
  //   marginBottom: 0,
  // },
  iconContainer: (size: IconSize) => ({
    position: "relative",
    justifyContent: "center",
    width: getIconSize[size],
    height: getIconSize[size],
    marginLeft: theme.spacing.core[50],
    marginRight: getIconSize[size] * -0.4,
    // alignSelf: "center",
  }),
  icon: {
    position: "absolute",
    right: 0,
  },
}));
