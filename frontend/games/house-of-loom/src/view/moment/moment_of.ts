// The moment a tap plays as, built from what it changed before it plays:
// each kind of change by the builder of its kind, in Full motion or with
// Less motion, each at the feel handed in.

import type { Change } from "../../rules/game/change";
import { type Motion, type StageAtTap, stillMoment } from "./build";
import { chargeMoment, letGoMoment } from "./dressing/charge";
import { clingMoment } from "./dressing/cling";
import { cutMoment } from "./dressing/cut";
import { dyedMoment, soakMoment } from "./dressing/dye";
import { holdMoment } from "./dressing/hold";
import { shakeMoment } from "./dressing/shake";
import { surpriseMoment } from "./dressing/surprise";
import { takeOffMoment } from "./dressing/take_off";
import { hopMoment, pictureMoment, refusalMoment } from "./dressing/taps";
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
      if (motion === "less") {
        return stillMoment(stage.is, feel);
      }
      return change.part === "fur" || change.part === "second"
        ? soakMoment(stage, feel)
        : dyedMoment(change.part, stage, feel);
    case "pattern":
      return motion === "full"
        ? soakMoment(stage, feel)
        : stillMoment(stage.is, feel);
    case "cut":
      return motion === "full"
        ? cutMoment(stage, feel)
        : stillMoment(stage.is, feel);
    case "charge":
      if (motion === "less") {
        return stillMoment(stage.is, feel);
      }
      return stage.held === undefined
        ? chargeMoment(stage, feel)
        : letGoMoment(stage.held, stage, feel);
    case "hold":
      return motion === "full"
        ? holdMoment(change.from, stage, feel)
        : stillMoment(stage.is, feel);
    case "letGo":
      return stage.held === undefined || motion === "less"
        ? stillMoment(stage.is, feel)
        : letGoMoment(stage.held, stage, feel);
    case "look":
      return change.how === "undo" || motion === "less"
        ? stillMoment(stage.is, feel)
        : surpriseMoment(change.how, stage, feel);
    case "hop":
      return motion === "full"
        ? hopMoment(stage, feel)
        : stillMoment(stage.is, feel);
    case "refused":
      return change.refusal.why === "albumFull" || motion === "less"
        ? stillMoment(stage.is, feel)
        : refusalMoment(stage, feel);
    case "picture":
      return motion === "full"
        ? pictureMoment(stage, feel)
        : stillMoment(stage.is, feel);
    case "backdrop":
    case "kept":
    case "shelf":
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
