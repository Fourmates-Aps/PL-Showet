import { spacing } from "../spacing";
import * as dimension from "./core";
import { page } from "./page";

export const card = {
  small: page.width / 2 - spacing.page.horizontal * 2,
  large: page.width - spacing.page.horizontal * 2,
  maxWidth: dimension.core[2400],
} as const;

export type CardSize = keyof typeof card;
