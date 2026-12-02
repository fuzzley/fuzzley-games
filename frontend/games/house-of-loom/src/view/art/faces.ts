// The faces a fuzzball's eyes make, each a way the design's eyes are drawn.

/** Every face, in the order the design lists them. */
export const FACES = [
  "rest",
  "blink",
  "wide",
  "happy",
  "cross",
  "sleepy",
  "wink",
] as const satisfies readonly string[];

/** A face a fuzzball's eyes make, such as "happy". */
export type Face = (typeof FACES)[number];
