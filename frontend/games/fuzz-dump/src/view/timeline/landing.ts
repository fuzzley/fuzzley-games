// A fuzzball landing, as it comes to rest from a clump, a fall or a
// tumble: it squashes as hard as it landed, sinking so its foot stays
// where it landed, springs back past its size and settles, and blinks.

import { type Draft, type DraftTrack, middleOf } from "./draft";

/**
 * Plays a fuzzball landing on its square at a time, as hard as its
 * weight, from 0 to 1, has it.
 */
export function land(
  draft: Draft,
  track: DraftTrack,
  atMs: number,
  weight: number,
): void {
  const { feel } = draft;
  const depth = feel.squash * weight;
  const inMs = feel.squashMs * feel.squashTurnAt;
  const backAtMs = atMs + inMs;
  const backMs = feel.squashMs - inMs;
  const { y } = middleOf(track.at);
  const springs = [
    ["scaleY", 1 - depth, 1],
    ["scaleX", 1 + depth * feel.bulge, 1],
    ["y", y + depth * feel.footSink, y],
  ] as const;
  for (const [channel, squashed, rested] of springs) {
    draft.key(track, channel, {
      atMs,
      ms: inMs,
      to: squashed,
      easing: "out",
    });
    draft.key(track, channel, {
      atMs: backAtMs,
      ms: backMs,
      to: rested,
      easing: "spring",
    });
  }
  const blinkAtMs = atMs + feel.landBlinkAfterMs;
  draft.face(track, blinkAtMs, "blink");
  draft.face(track, blinkAtMs + feel.blink.blinkMs, "rest");
}
