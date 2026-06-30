import { core } from "../spacing/core";
import { page } from "../spacing/page";

export const mediaPlayer = {
  imageBottomPosition: core[300] + page.bottom,
  nowPlayingGradientWidth: core[200],
  snapPointDifference: core[200],
} as const;
