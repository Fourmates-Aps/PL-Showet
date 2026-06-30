import { Ref } from "react";
import { Text as RNText } from "react-native";
import { TextProps as RNTextProps } from "react-native/Libraries/Text/Text";
import { SkeletonTextProps } from "../Skeleton";
import { ForegroundColor } from "@/theme/color/foreground";
import { FontSize } from "@/theme/font/size";
import { UnistylesVariants } from "react-native-unistyles";
import { styles } from "./styles";


export type TextProps = RNTextProps &
  TextStyleProps &
  Variant & {
    ref?: Ref<RNText>;
    loading?: boolean;
    skeletonProps?: SkeletonTextProps;
  };
  
export interface TextStyleProps {
  size?: FontSize;
  color?: ForegroundColor;
  align?: TextAlign;
}

export type Variant = UnistylesVariants<typeof styles>;
export type TextAlign = "left" | "center" | "right";

