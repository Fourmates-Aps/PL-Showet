import { ColorTokenVariant } from "../types";
import { core as Color } from "./core";

const light = {
  primary: Color["purple-100"],
  secondary: Color["gold-400"],
  tertiary: Color["purple-300"],
  onPrimary: Color["purple-100"],
  onSecondary: Color["purple-100"],
  onTertiary: Color["purple-800"],
  dimmed: Color["purple-200"],
  active: Color["gold-400"],

  onPrimaryButton: Color["purple-100"],
  onSecondaryButton: Color["gold-900"],

  radioButtonHeadlineDefault: Color["purple-100"],
  radioButtonHeadlineActive: Color["gold-900"],

  // tertiary: Color["neutral-500"],
  // accent: Color["neutral-500"],
  attention: Color["red-500"],
  // success: Color["neutral-500"],
  disabled: Color["neutral-400"],
  onAccent: Color["gold-900"],
  onDisabled: Color["neutral-300"],
  onHighlighted: Color["purple-100"],
  onElevated: Color["purple-100"],
  onAttention: Color["red-900"],
  onMotw: Color["neutral-100"],
  // elevated: Color["neutral-500"],
  // secondaryOnElevated: Color["neutral-500"],
  // onSecondary: Color["neutral-500"],

  price: Color["purple-500"],
  onInverse: Color["neutral-100"],
  required: Color["red-500"],
  placeholder: Color["neutral-500"],
  selection: Color["purple-600"],
  input: Color["purple-800"],
  lastPlace: Color["neutral-900"],

  onSuccess: Color["green-900"],
  success: Color["green-500"],
  // strong: Color["neutral-500"],
} as const;

// const dark: ColorTokenVariant<typeof light> = {
//   primary: Color["purple-100"],
//   secondary: Color["gold-400"],
//   tertiary: Color["neutral-100"],
//   onPrimary: Color["purple-100"],
//   onSecondary: Color["gold-900"],
//   onTertiary: Color["purple-800"],
//   dimmed: Color["purple-200"],

//   onPrimaryButton: Color["purple-100"],
//   onSecondaryButton: Color["gold-900"],

//   radioButtonHeadlineDefault: Color["purple-100"],
//   radioButtonHeadlineActive: Color["gold-900"],

//   // tertiary: Color["neutral-500"],
//   // accent: Color["neutral-500"],
//   attention: Color["red-500"],
//   // success: Color["neutral-500"],
//   disabled: Color["neutral-400"],
//   onAccent: Color["gold-900"],
//   onDisabled: Color["neutral-300"],
//   onHighlighted: Color["purple-800"],
//   onElevated: Color["purple-800"],
//   onAttention: Color["neutral-100"],
//   onMotw: Color["neutral-100"],
//   // elevated: Color["neutral-500"],
//   // secondaryOnElevated: Color["neutral-500"],
//   // onSecondary: Color["neutral-500"],

//   price: Color["purple-500"],
//   onInverse: Color["neutral-100"],
//   required: Color["red-500"],
//   placeholder: Color["neutral-500"],
//   selection: Color["purple-600"],
//   input: Color["purple-800"],
//   // strong: Color["neutral-500"],
// };

export const foreground = { light, dark: light };
export type ForegroundColor = keyof typeof light;
