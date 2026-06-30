import * as dimension from "./core";

export const avatar = {
  s: dimension.core[200],
  m: dimension.core[300],
  l: dimension.core[400],
  xl: dimension.core[600],
  xxl: dimension.core[1200],
} as const;

export type AvatarSize = keyof typeof avatar;
