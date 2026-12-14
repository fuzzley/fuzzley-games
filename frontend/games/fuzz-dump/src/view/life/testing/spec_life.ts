import { isMidBlink } from "@fz/core/motion";
import { type Feel, PINNED_FEEL } from "../../timeline/feel";
import type { LifeFeel } from "../life_feel";

/** A feel of the life's own for the specs, apart from the pinned one, whose numbers only its own spec and the storyboards' spec hold. */
export const SPEC_LIFE: LifeFeel = {
  glance: 0.5,
  glanceMs: 100,
  tellStretch: 0.2,
  tellBob: 0.05,
  tellBobRadianMs: 100,
  worriedRows: 3,
  worryLook: 0.5,
  dozeUnder: 3,
  dozeAfterMs: 10000,
  shakeSettlesMs: 2000,
  landingBlinkMs: 30,
};

/** The view's feel with no blinks, so none falls in a spec that isn't about them. */
export const UNBLINKING: Feel = {
  ...PINNED_FEEL,
  blink: { blinkMs: 0, blinkLeastMs: 2000, blinkMostMs: 4000 },
};

/** The view's feel with blinks of the specs' own timing: 100 ms each, every 2 to 4 s. */
export const BLINKING: Feel = {
  ...PINNED_FEEL,
  blink: { blinkMs: 100, blinkLeastMs: 2000, blinkMostMs: 4000 },
};

/** The view's feel with blinks of 100 ms so far apart that none falls in a spec, but a landing's. */
export const SELDOM_BLINKING: Feel = {
  ...PINNED_FEEL,
  blink: { blinkMs: 100, blinkLeastMs: 1e9, blinkMostMs: 1e9 },
};

/** Returns the first time of play, from one on, at which a fuzzball with an id is in one of the blinks a feel's timing gives it. */
export function blinkMsOf(id: number, feel: Feel, fromMs = 0): number {
  let ms = fromMs;
  while (!isMidBlink(id, ms, feel.blink)) ms += 1;
  return ms;
}
