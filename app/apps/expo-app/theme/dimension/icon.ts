import * as dimension from "./core";

export const icon = {
  xxs: dimension.core[100],
  xs: dimension.core[150],
  s: dimension.core[200],
  m: dimension.core[300],
  l: dimension.core[400],
  xl: dimension.core[500],
  xxl: dimension.core[600],
  xxxl: dimension.core[1600],
} as const;

export type IconSize = keyof typeof icon;
