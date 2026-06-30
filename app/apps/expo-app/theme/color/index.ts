import { ThemeVariant } from "../types";
import { background } from "./background";
import { foreground } from "./foreground";
import { gradient } from "./gradient";

const light = {
  background: background.light,
  foreground: foreground.light,
  gradient: gradient.light,
} as const;

const dark: ThemeVariant<typeof light> = {
  background: background.dark,
  foreground: foreground.dark,
  gradient: gradient.dark,
} as const;

export const color = { light, dark };
