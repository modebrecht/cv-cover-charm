/** Physical geometry shared by the web, PDF and native Word title sheets. */
const INSET = 14;
const EDGE = 0.65;
const WIDTH = 210 - 2 * INSET;
const HEIGHT = 297 - 2 * INSET;
export const RAHMEN_COVER_RAILS = [
  { x: INSET, y: INSET, w: WIDTH, h: EDGE },
  { x: INSET, y: INSET + HEIGHT - EDGE, w: WIDTH, h: EDGE },
  { x: INSET, y: INSET + EDGE, w: EDGE, h: HEIGHT - 2 * EDGE },
  { x: INSET + WIDTH - EDGE, y: INSET + EDGE, w: EDGE, h: HEIGHT - 2 * EDGE },
] as const;
