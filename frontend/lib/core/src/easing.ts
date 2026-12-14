// The easings several games name alike: how far through its way a key moves
// its number a share through its time, as `keyframes.ts`' `valueAt()` and a
// flourish that eases take it. A game whose keys name easings spreads these
// into its own table, beside those only it has, under the names they have
// here.

import { easeOutCubic } from "./math";

/** Says how far through its way an easing has moved a number a share through its time. */
export type Ease = (done: number) => number;

/**
 * Each easing several games name alike: `linear`, a straight line, and `out`,
 * fast then slowing, on a cubic curve.
 */
export const SHARED_EASE = {
  linear: (done) => done,
  out: easeOutCubic,
} as const satisfies Readonly<Record<string, Ease>>;
