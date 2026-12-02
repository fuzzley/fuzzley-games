// A wish broken, as the sketch's cheer() hears it: where the visitor minds,
// as it minds a thing it won't wear, a while after the change lands its
// eyes cross and, as its dislike() plays it, it shakes, the shake dying
// away, sounding its dislike; where it doesn't mind, the wish's sigh sounds
// as the change lands.

import type { FeelTuning } from "../feel";
import type { Motion } from "../less_motion";
import type { Moment } from "../moment";
import { LayerDraft, laidOver } from "./layer";

/** Returns a moment with the visitor minding a wish broken laid over it, from a while after the change lands: its eyes crossed, sounding its dislike, and in Full motion its shake. */
export function minded(
  moment: Moment,
  landedMs: number,
  feel: FeelTuning,
  motion: Motion,
): Moment {
  const atMs = landedMs + feel.mindAfterMs;
  const draft = new LayerDraft()
    .face(atMs, "cross")
    .face(atMs + feel.crossMs, "rest")
    .plays(atMs, "dislike");
  if (motion === "full") {
    const untilMs = atMs + feel.shakeMs;
    draft.body.of("turn").trace(atMs, untilMs, (ms) => {
      const since = ms - atMs;
      return (
        feel.dislikeTurn *
        Math.sin((2 * Math.PI * since) / feel.dislikeSwingMs) *
        (1 - since / feel.shakeMs)
      );
    });
  }
  return laidOver(moment, draft.layer(), feel);
}

/** Returns a moment with a wish broken that the visitor doesn't mind sighing as the change lands. */
export function sighed(
  moment: Moment,
  landedMs: number,
  feel: FeelTuning,
): Moment {
  return laidOver(
    moment,
    new LayerDraft().plays(landedMs, "wish-off").layer(),
    feel,
  );
}
