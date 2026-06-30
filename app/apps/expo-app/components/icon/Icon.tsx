import { ForegroundColor } from "@/theme/color/foreground";
import { IconSize, icon as iconSize } from "@/theme/dimension/icon";
import { IconProps as TablerIconProps } from "@tabler/icons-react-native";
import { useUnistyles } from "react-native-unistyles";
import { filled, IconFilled as IconFilledName, IconOutline, outline } from "./list";

interface BaseIconProps extends Omit<TablerIconProps, "width" | "height" | "color"> {
  size?: IconSize;
  color?: ForegroundColor;
}

export interface IconOutlineProps extends BaseIconProps {
  name: IconOutline;
  variant?: "outline";
}

export interface IconFilledProps extends BaseIconProps {
  name: IconFilledName;
  variant: "filled";
}

export type IconProps = IconOutlineProps | IconFilledProps;

export function Icon({ name, variant, size = "xs", color = "primary", strokeWidth = 1.75, ...props }: IconProps) {
  const IconComponent = variant === "filled" ? filled[name] : outline[name];
  const width = iconSize[size];
  const {
    theme: {
      color: { foreground },
    },
  } = useUnistyles();
  return <IconComponent {...props} width={width} height={width} color={foreground[color]} strokeWidth={strokeWidth} />;
}
