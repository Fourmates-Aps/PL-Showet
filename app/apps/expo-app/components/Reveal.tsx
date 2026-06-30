import { motion } from "@/theme/motion";
import { AnimateIn, AnimateInProps } from "./AnimateIn";
import { Text } from "./text/Text";
import { TextProps } from "./text/types";
import { font } from "@/theme/font";
import { core } from "@/theme/dimension/core";

const containerDelay = motion.duration.text.delay;

interface RevealProps extends AnimateInProps {
  height: number;
  onAnimationEnd?: () => void;
}

export function Reveal({ children, delay = 0, height, style, initialPosition, duration, onAnimationEnd }: RevealProps) {
  return (
    <AnimateIn
      style={[{ overflow: "hidden", height }, style]}
      initialPosition={initialPosition ?? Math.max(height / 6, core[150])}
      delay={delay + containerDelay}
      onAnimationEnd={onAnimationEnd}
      duration={duration}
    >
      <AnimateIn initialPosition={height} delay={delay} duration={duration}>
        {children}
      </AnimateIn>
    </AnimateIn>
  );
}

interface RevealTextProps extends Omit<RevealProps, "height"> {
  children: string[];
  initialDelay?: number;
  textProps?: TextProps;
}

export const RevealText = ({ children, delay = 0, textProps }: RevealTextProps) => {
  const lineHeightMultiplier = textProps?.variant === "h1" ? font.lineHeight.heading : font.lineHeight.text;
  const fontSize = font.size[textProps?.size ?? 4];
  const lineHeight = fontSize * lineHeightMultiplier;

  return children.map((child, index) => (
    <Reveal key={child} delay={delay + index * motion.duration.text.staggerDelay} height={lineHeight}>
      <Text {...textProps} style={[{ fontSize, lineHeight, height: lineHeight }, textProps?.style]}>
        {child}
      </Text>
    </Reveal>
  ));
};
