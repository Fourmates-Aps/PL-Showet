import * as dimension from "./core";

export const borderRadius = {
  xsmall: 2,
  small: dimension.core[25],
  medium: dimension.core[50],
  large: dimension.core[100],
  xlarge: dimension.core[200],
  round: Number.MAX_SAFE_INTEGER,
};

export type BorderRadius = keyof typeof borderRadius;
