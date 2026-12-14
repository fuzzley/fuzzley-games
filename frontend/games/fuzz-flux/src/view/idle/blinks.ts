// A fuzzball's blinks between moves and through them: each blinks every
// so often, at moments its id and the time choose through `@fz/core/motion`'s
// `isMidBlink()`, so a frame is a time, the board blinks alike on every
// run, and no two fuzzballs keep step.

import { isMidBlink } from "@fz/core/motion";
import type { FeelTuning } from "../timeline/config/feel";
import type { Sampled } from "../timeline/timeline";

/** Writes a sampled fuzzball's eyes shut into its record, where they rest open at a moment on the scene's clock and it is in one of its blinks, and returns the record. */
export function blinkAt(feel: FeelTuning, ms: number, into: Sampled): Sampled {
  const piece = into.drawn;
  if (
    into.face === "rest" &&
    piece?.what === "fuzzball" &&
    isMidBlink(piece.id, ms, feel)
  ) {
    into.face = "blink";
  }
  return into;
}
