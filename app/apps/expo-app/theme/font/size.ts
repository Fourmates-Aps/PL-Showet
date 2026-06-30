const BASE_SIZE = 16 as const;
const BASE_INDEX = 4 as const;
const SCALE = 1.2 as const;

const scale = (power: number) => Math.round(BASE_SIZE * Math.pow(SCALE, power - BASE_INDEX) - 0.2);

export const size = {
  0: scale(0),
  1: scale(1),
  2: scale(2),
  3: scale(3),
  4: scale(4),
  5: scale(5),
  6: scale(6),
  7: scale(7),
  8: scale(8),
  9: scale(9),
  10: scale(10),
  11: scale(11),
  12: scale(12),
  13: scale(13),
  14: scale(14),
  15: scale(15),
  16: scale(16),
} as const;

export const variantFontSizes = {
  h1: size[9],
  h2: size[7],
  h3: size[6],
  h4: size[5],
  fixture: size[8],
} as const;

export type FontSize = keyof typeof size;

// export const fontSize = (size: FontSize, lineHeight: number = DEFAULT_LINE_HEIGHT) => {
//   const fontSize = size === 0 ? 0 : scale(size);

//   return { fontSize, lineHeight: fontSize * lineHeight };
// };
