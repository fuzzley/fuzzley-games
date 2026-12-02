// A whole room changed at once: made over by Surprise me, as the sketch's
// furnishAll() plays it, the new room showing from the tap and each of its
// things landing in turn, back to front, a while apart, from a poof's while
// after the tap, the eyes shut and then happy; and any of them at once,
// sounding, as the sketch plays Restart and Undo, and as Surprise me plays
// with Less motion.

import { SPOT_IDS } from "../../../rules/catalog/spots";
import type { Change } from "../../../rules/game/change";
import type { Decor } from "../../../rules/house/decor";
import { MomentDraft, type StageAtTap, stillMoment } from "../build";
import { MADE_OVER_SOUNDS } from "../dressing/surprise";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";
import { landIn } from "./landing";

/** A way of changing a whole room at once, as its change names it: Undo, Restart or Surprise me. */
export type RoomMadeOver = Extract<Change, { readonly kind: "decor" }>["how"];

/**
 * Returns the moment Surprise me makes a room over in: each spot the room
 * fills landing in turn, back to front, and the eyes shut until a while
 * after the first lands, then happy until the last has settled and a gap
 * more, sounding as it starts.
 */
export function surpriseRoomMoment(
  decor: Decor,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel).plays(0, "surprise");
  const spots = SPOT_IDS.filter((spot) => decor[spot] !== undefined);
  spots.forEach((spot, order) => {
    landIn(draft, spot, feel.poofMs + order * feel.roomSurpriseGapMs, feel);
  });
  const endsAt =
    feel.poofMs +
    spots.length * feel.roomSurpriseGapMs +
    feel.dropMs +
    feel.roomSettleMs;
  draft
    .face(0, "blink")
    .face(feel.poofMs + feel.roomSurpriseBlinkMs, "happy")
    .face(endsAt, "rest");
  return draft.finish();
}

/** Returns the moment a whole room changes in at once, sounding as its way of changing it does. */
export function roomAtOnceMoment(
  how: RoomMadeOver,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  return stillMoment(stage.is, feel, MADE_OVER_SOUNDS[how]);
}
