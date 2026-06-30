import * as dimension from "../dimension/core";

const TOKENS = [0, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600] as const;

export const core = TOKENS.reduce(
  (acc, cur) => {
    const dimensionValue = dimension.core?.[cur];

    if (!dimensionValue) return acc;

    return { ...acc, [cur]: dimensionValue };
  },
  {} as Record<Spacing, number>,
);

export type Spacing = (typeof TOKENS)[number];
