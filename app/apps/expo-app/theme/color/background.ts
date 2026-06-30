import { ColorTokenVariant } from "../types";
import * as color from "./core";

const light = {
  primary: color.core["purple-900"],
  secondary: color.core["purple-800"],
  tertiary: color.core["neutral-100"],
  statusBar: color.core["neutral-500"],
  highlighted: color.core["purple-600"],
  accent: color.core["gold-500"],
  attention: color.core["red-500"],
  // success: color.core["neutral-500"],
  disabled: color.core["neutral-500"],
  elevated: color.core["purple-700"],

  motw: color.core["orange-500"],
  mediaPlayer: color.core["purple-800"],

  buttonPrimaryTop: color.core["purple-500"],
  buttonPrimaryBottom: color.core["purple-600"],
  buttonPrimaryShadow: color.core["purple-800"],

  buttonSecondaryTop: color.core["gold-500"],
  buttonSecondaryBottom: color.core["gold-700"],
  buttonSecondaryShadow: color.core["gold-800"],

  buttonDisabledTop: color.core["neutral-500"],
  buttonDisabledBottom: color.core["neutral-600"],
  buttonDisabledShadow: color.core["neutral-700"],

  radioButtonDefault: color.core["purple-700"],
  radioButtonDefaultContent: color.core["clear"],
  radioButtonActive: color.core["gold-600"],
  radioButtonActiveContent: color.core["gold-800"],
  radioButtonDisabled: color.core["neutral-500"],

  episode: color.core["purple-800"],
  promotion: color.core["gold-800"],

  // secondaryOnElevated: color.core["neutral-500"],
  // onSecondary: color.core["neutral-500"],
  inverse: color.core["purple-800"],
  // strong: color.core["neutral-500"],
  transparent: color.core["clear"],

  header: color.core["purple-900"],

  skeletonPrimaryBackground: color.core["neutral-400"],
  skeletonPrimaryHighlight: color.core["neutral-300"],

  skeletonSecondaryBackground: color.core["purple-700"],
  skeletonSecondaryHighlight: color.core["purple-600"],

  success: color.core["green-500"],
} as const;

// const dark: ColorTokenVariant<typeof light> = {
//   primary: color.core["purple-900"],
//   secondary: color.core["purple-800"],
//   tertiary: color.core["neutral-100"],
//   statusBar: color.core["neutral-500"],
//   highlight: color.core["purple-100"],
//   accent: color.core["gold-500"],
//   attention: color.core["red-500"],
//   // success: color.core["neutral-500"],
//   disabled: color.core["neutral-500"],
//   elevated: color.core["neutral-200"],

//   motw: color.core["orange-500"],
//   mediaPlayer: color.core["purple-800"],

//   buttonPrimaryTop: color.core["purple-500"],
//   buttonPrimaryBottom: color.core["purple-600"],
//   buttonPrimaryShadow: color.core["purple-800"],

//   buttonSecondaryTop: color.core["gold-500"],
//   buttonSecondaryBottom: color.core["gold-700"],
//   buttonSecondaryShadow: color.core["gold-800"],

//   buttonDisabledTop: color.core["neutral-500"],
//   buttonDisabledBottom: color.core["neutral-600"],
//   buttonDisabledShadow: color.core["neutral-700"],

//   radioButtonDefault: color.core["purple-700"],
//   radioButtonDefaultContent: color.core["clear"],
//   radioButtonActive: color.core["gold-600"],
//   radioButtonActiveContent: color.core["gold-800"],
//   radioButtonDisabled: color.core["neutral-500"],

//   episode: color.core["purple-800"],
//   promotion: color.core["gold-900"],

//   // secondaryOnElevated: color.core["neutral-500"],
//   // onSecondary: color.core["neutral-500"],
//   inverse: color.core["purple-800"],
//   // strong: color.core["neutral-500"],
//   transparent: color.core["clear"],

//   header: color.core["purple-900"],

//   skeletonPrimaryBackground: color.core["neutral-400"],
//   skeletonPrimaryHighlight: color.core["neutral-300"],

//   skeletonSecondaryBackground: color.core["purple-700"],
//   skeletonSecondaryHighlight: color.core["purple-600"],
// };

export const background = { light, dark: light };
export type BackgroundColor = keyof typeof light;
