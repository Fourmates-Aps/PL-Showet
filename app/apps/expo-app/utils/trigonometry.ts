// const rad2deg = (radians: number) => radians * (180 / Math.PI);
const deg2rad = (degrees: number) => degrees * (Math.PI / 180);

export const cot = (x: number) => 1 / Math.tan(deg2rad(x));
export const tan = (x: number) => Math.tan(deg2rad(x));
