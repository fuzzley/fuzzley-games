// The moment a tap plays as, built from what it changed before it plays:
// each kind of change by the builder of its kind in Full motion, or its
// version with Less motion, each at the feel handed in, with what it did
// to the wishes of the visit in play laid over it.

import type { Change } from "../../rules/game/change";
import type { StageAtTap } from "./build";
import { chargeMoment, letGoMoment } from "./dressing/charge";
import { clingMoment } from "./dressing/cling";
import { cutMoment } from "./dressing/cut";
import { dyedMoment, soakMoment } from "./dressing/dye";
import { holdMoment } from "./dressing/hold";
import { shakeMoment } from "./dressing/shake";
import { surpriseMoment } from "./dressing/surprise";
import { takeOffMoment } from "./dressing/take_off";
import { hopMoment, pictureMoment, refusalMoment } from "./dressing/taps";
import { wearMoment } from "./dressing/wear";
import type { FeelTuning } from "./feel";
import { type Motion, lessMomentOf } from "./less_motion";
import type { Moment } from "./moment";
import { answerMoment } from "./room/answer";
import { furnishMoment, takenOutMoment } from "./room/landing";
import { roomAtOnceMoment, surpriseRoomMoment } from "./room/made_over";
import { tintMoment } from "./room/tint";
import { arriveMoment } from "./visits/arrive";
import { doneMoment } from "./visits/done";
import { withWishes } from "./visits/wishes";

/**
 * Returns the moment a tap's change plays as, from the stage as the tap
 * landed, at a feel, in a motion, its version chosen as it is built, with
 * what it did to the wishes of the visit in play laid over it.
 */
export function momentOf(
  change: Change,
  stage: StageAtTap,
  feel: FeelTuning,
  motion: Motion,
): Moment {
  const moment =
    motion === "less"
      ? lessMomentOf(change, stage, feel)
      : fullMomentOf(change, stage, feel);
  return withWishes(moment, change, stage, feel, motion);
}

/**
 * Returns the moment a tap's change plays as in Full motion: by the builder
 * of its kind, or, for a change that moves nothing, as it plays with Less
 * motion, at once with its sound.
 */
function fullMomentOf(
  change: Change,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  switch (change.kind) {
    case "wear": {
      const { slot, was, is } = change;
      if (is !== undefined) {
        return wearMoment(
          slot,
          is,
          change.wishes.ticked.length > 0,
          stage,
          feel,
        );
      }
      return was === undefined
        ? lessMomentOf(change, stage, feel)
        : takeOffMoment(slot, was, stage, feel);
    }
    case "cling":
      return change.on
        ? clingMoment(
            change.clingers[0],
            change.wishes.ticked.length > 0,
            stage,
            feel,
          )
        : lessMomentOf(change, stage, feel);
    case "shake":
      return shakeMoment(stage, feel);
    case "dye":
      return change.part === "fur" || change.part === "second"
        ? soakMoment(stage, feel, "dye")
        : dyedMoment(change.part, stage, feel);
    case "pattern":
      return soakMoment(stage, feel, "pattern");
    case "cut":
      return cutMoment(stage, feel);
    case "charge":
      return stage.held === undefined
        ? chargeMoment(stage, feel)
        : letGoMoment(stage.held, stage, feel);
    case "hold":
      return holdMoment(change.from, stage, feel);
    case "letGo":
      return stage.held === undefined
        ? lessMomentOf(change, stage, feel)
        : letGoMoment(stage.held, stage, feel);
    case "look":
      return change.how === "undo"
        ? lessMomentOf(change, stage, feel)
        : surpriseMoment(change.how, stage, feel);
    case "hop":
      return hopMoment(stage, feel);
    case "refused":
      return change.refusal.why === "albumFull"
        ? lessMomentOf(change, stage, feel)
        : refusalMoment(stage, feel);
    case "picture":
      return pictureMoment(stage, feel);
    case "place":
      return change.is === undefined
        ? takenOutMoment(change.spot, stage, feel)
        : furnishMoment(
            change.spot,
            change.wishes.ticked.length > 0,
            stage,
            feel,
          );
    case "tint":
      return tintMoment(change.spot, stage, feel);
    case "decor":
      return change.how === "surprise"
        ? surpriseRoomMoment(change.is, stage, feel)
        : roomAtOnceMoment(change.how, stage, feel);
    case "answer":
      return answerMoment(change, stage, feel);
    case "backdrop":
    case "kept":
    case "deleted":
    case "shelf":
    case "dressedUp":
    case "moved":
    case "unshown":
    case "welcomed":
      return lessMomentOf(change, stage, feel);
    case "begin":
      return arriveMoment(change, stage, feel);
    case "judged":
      return doneMoment(change, stage, feel);
  }
}
