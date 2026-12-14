/**
 * The layers the board is drawn in, back to front: the tray, its ground and
 * wall, lanes, rails, static, knobs, floor and rim; the fuzzballs; the
 * tufts of fluff they throw; static's bolts and sparks, which run across
 * them; and the lines over the board, the points and a chain's mark.
 */
export const LAYERS = [
  "tray",
  "fuzzballs",
  "fluff",
  "static",
  "lines",
] as const satisfies readonly string[];

/** One of the layers the board is drawn in, such as "fuzzballs". */
export type Layer = (typeof LAYERS)[number];
