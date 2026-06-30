import { lineHeight } from "@/theme/font/lineHeight";
import SkeletonLoading, { SkeletonLoading as SkeletonLoadingProps } from "expo-skeleton-loading";
import { FC, ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet, UnistylesRuntime, UnistylesVariants } from "react-native-unistyles";

export const SkeletonBase = SkeletonLoading as FC<SkeletonLoadingProps & { children: ReactNode }>;

export type SkeletonColor = "primary" | "secondary";

export interface SkeletonProps {
  children?: ReactNode;
  loading?: boolean;
  color?: SkeletonColor;
}

const theme = UnistylesRuntime.getTheme();

const background: Record<SkeletonColor, string> = {
  primary: theme.color.background.skeletonPrimaryBackground,
  secondary: theme.color.background.skeletonSecondaryBackground,
};

const highlight: Record<SkeletonColor, string> = {
  primary: theme.color.background.skeletonPrimaryHighlight,
  secondary: theme.color.background.skeletonSecondaryHighlight,
};

type Width = UnistylesVariants<typeof styles>;

export const Skeleton = ({ children, loading: isLoading = true, color = "primary" }: SkeletonProps) => {
  if (!isLoading) return children;

  return (
    <SkeletonBase background={background[color]} highlight={highlight[color]}>
      {children}
    </SkeletonBase>
  );
};

export type SkeletonTextProps = SkeletonProps & Partial<Width>;

export const SkeletonText = ({ children, width, loading: isLoading = true, color = "primary" }: SkeletonTextProps) => {
  styles.useVariants({ width });

  if (!isLoading) return children;

  return (
    <SkeletonBase background={background[color]} highlight={highlight[color]}>
      <View style={[styles.placeholder, { backgroundColor: background[color] }]}>
        <View style={[styles.hidden]}>{children}</View>
      </View>
    </SkeletonBase>
  );
};

const styles = StyleSheet.create((theme) => ({
  placeholder: {
    borderRadius: 1,
    color: "rgba(255,255,255,0)",
    transform: [{ scaleY: 1 / lineHeight.text }],

    variants: {
      width: {
        small: { width: theme.dimension.core["400"] },
        medium: { width: theme.dimension.core["800"] },
        large: { width: theme.dimension.core["1200"] },
      },
    },
  },
  hidden: {
    opacity: 0,
  },
}));
