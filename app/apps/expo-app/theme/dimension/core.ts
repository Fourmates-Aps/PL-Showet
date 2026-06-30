const BASE = 16;
const TOKENS = [0, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1600, 2000, 2400, 3200] as const;

const scale = (token: number) => (token ? (BASE * token) / 100 : 0);

export type Dimension = (typeof TOKENS)[number];
export const core = TOKENS.reduce((acc, cur) => ({ ...acc, [cur]: scale(cur) }), {} as Record<Dimension, number>);
