export const core = {
  horizontalVideo: 16 / 9,
  verticalVideo: 9 / 16,
  image: 4 / 3,
  square: 1 / 1,
  verticalCard: 2 / 3,
  horizontalCard: 3 / 2,
};

export type AspectRatio = keyof typeof core;
