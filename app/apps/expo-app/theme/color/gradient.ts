import { ComponentProps } from "react";
import * as color from "./core";
import { LinearGradient } from "expo-linear-gradient";
import { GradientTokenVariant } from "@/theme/types";
import { background } from "./background";
import { getSingleColorGradientEasing } from "@/utils/getSingleColorGradientEasing";

export type GradientProps = ComponentProps<typeof LinearGradient>;

const light = {
  buttonPrimary: {
    colors: [background.light.buttonPrimaryTop, background.light.buttonPrimaryBottom],
  },
  buttonSecondary: {
    colors: [background.light.buttonSecondaryTop, background.light.buttonSecondaryBottom],
  },
  buttonDisabled: {
    colors: [background.light.buttonDisabledTop, background.light.buttonDisabledBottom],
  },
  emptyFixtures: {
    colors: [color.core["purple-700"], color.core["purple-800"]],
  },
  card: {
    colors: [`${background.light.episode}00`, `${background.light.episode}ff`],
    locations: [0.4, 1],
  },
  promotion: getSingleColorGradientEasing(background.light.promotion),
  bottomOverlay: getSingleColorGradientEasing(background.light.primary),
  elevated: getSingleColorGradientEasing(background.light.elevated),
  input: {
    colors: [color.core["neutral-200"], color.core["neutral-400"]],
  },
  mediaPlayer: {
    colors: [`${background.light.mediaPlayer}00`, `${background.light.mediaPlayer}ff`],
    locations: [0.4, 1],
  },
} as const;

const dark: GradientTokenVariant<typeof light> = {
  buttonPrimary: {
    colors: [background.dark.buttonPrimaryTop, background.dark.buttonPrimaryBottom],
  },
  buttonSecondary: {
    colors: [background.dark.buttonSecondaryTop, background.dark.buttonSecondaryBottom],
  },
  buttonDisabled: {
    colors: [background.dark.buttonDisabledTop, background.dark.buttonDisabledBottom],
  },
  emptyFixtures: {
    colors: [color.core["purple-700"], color.core["purple-800"]],
  },
  card: {
    colors: [`${background.dark.episode}00`, `${background.dark.episode}ff`],
    locations: [0.4, 1],
  },
  promotion: getSingleColorGradientEasing(background.dark.promotion),
  bottomOverlay: getSingleColorGradientEasing(background.dark.primary),
  elevated: getSingleColorGradientEasing(background.light.elevated),
  input: {
    colors: [color.core["neutral-100"], color.core["neutral-200"]],
  },
  mediaPlayer: {
    colors: [`${color.core["purple-800"]}00`, `${color.core["purple-800"]}ff`],
    locations: [0.4, 1],
  },
} as const;

export const gradient = {
  light,
  dark,
} as const;
