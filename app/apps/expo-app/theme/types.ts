import { GradientProps } from "./color/gradient";

export type ColorTokenVariant<T> = Record<keyof T, string>;
export type GradientTokenVariant<T> = Record<keyof T, GradientProps>;

export type ThemeVariant<T> = {
  [K in keyof T]: T[K] extends Record<string, string | GradientProps>
    ? K extends "gradient"
      ? Record<keyof T[K], GradientProps> // When K is "gradient", use GradientProps
      : Record<keyof T[K], string> // Otherwise use string
    : ThemeVariant<T[K]>; // Recursively enforce the structure
};
