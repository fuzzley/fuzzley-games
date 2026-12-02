// The moment a tap plays as, built from what it changed before it plays:
// each kind of change by the builder of its kind, in Full motion or with
// Less motion, each at the feel handed in.

import type { Change } from "../../rules/game/change";
import { type Motion, type StageAtTap, stillMoment } from "./build";
import { clingMoment } from "./dressing/cling";
import { shakeMoment } from "./dressing/shake";
import { takeOffMoment } from "./dressing/take_off";
import { wearMoment, wornAtOnce } from "./dressing/wear";
import type { FeelTuning } from "./feel";
import type { Moment } from "./moment";

/**
 * Returns the moment a tap's change plays as, from the stage as the tap
 * landed, at a feel, in a motion, its version chosen as it is built.
 */
export function momentOf(
  change: Change,
  stage: StageAtTap,
  feel: FeelTuning,
  motion: Motion,
): Moment {
  switch (change.kind) {
    case "wear": {
      const { slot, was, is } = change;
      const liked = change.wishes.ticked.length > 0;
      if (is !== undefined) {
        return motion === "less"
          ? wornAtOnce(liked, stage, feel)
          : wearMoment(slot, is, liked, stage, feel);
      }
      return was === undefined || motion === "less"
        ? stillMoment(stage.is, feel)
        : takeOffMoment(slot, was, stage, feel);
    }
    case "cling":
      return change.on && motion === "full"
        ? clingMoment(
            change.clingers[0],
            change.wishes.ticked.length > 0,
            stage,
            feel,
          )
        : stillMoment(stage.is, feel);
    case "shake":
      return motion === "full"
        ? shakeMoment(stage, feel)
        : stillMoment(stage.is, feel);
    case "dye":
    case "cut":
    case "pattern":
    case "charge":
    case "backdrop":
    case "look":
    case "hold":
    case "letGo":
    case "hop":
    case "picture":
    case "kept":
    case "shelf":
    case "refused":
    case "place":
    case "tint":
    case "decor":
    case "answer":
    case "dressedUp":
    case "moved":
    case "begin":
    case "judged":
      return stillMoment(stage.is, feel);
    default:
      return change satisfies never;
  }
}
