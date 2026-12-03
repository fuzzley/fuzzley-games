// Less motion's version of each moment of the dressing room, chosen as the
// moment is built, as the design decides: a thing put on or a clinger
// appears on at once rather than flying, the eyes blinking; the fur's
// changes, a whole look's and Shake off land at once; a hold still charges
// the fur a level at a time; a hop, a refusal and a picture keep only their
// faces; no fluff, no flash, no crackle and no flicker; and every sound as
// in Full motion, but a thing's or a clinger's, which sounds as it appears,
// at once; a visitor shows at once, with its card, and a visit done shows
// its card at once. In a room, a thing put in is there at once with the
// sound it lands with, the eyes happy as long as in Full motion where it
// grants a wish, a thing dyed and a room made over show at once, sounding,
// and a room thing answers a tap with its sound alone, a lamp it switches
// lit at once; Dress up stands the look in the room at once, through a
// door. A move to another place shows it at once, with the house's sound
// at the house card and a door's into a room. A change that moves nothing
// plays this version in Full motion too.

import type { Change } from "../../rules/game/change";
import type { Face } from "../art/faces";
import type { SoundName } from "../sounds/sounds";
import { MomentDraft, type StageAtTap, stillMoment } from "./build";
import { chargeSound, letGoSounds, stopsCharging } from "./dressing/charge";
import { calmHoldMoment } from "./dressing/hold";
import { shakenOff } from "./dressing/shake";
import { MADE_OVER_SOUNDS } from "./dressing/surprise";
import { wornAtOnce } from "./dressing/wear";
import type { FeelTuning } from "./feel";
import type { Moment } from "./moment";
import { answeredAtOnce } from "./room/answer";
import { placedAtOnce, takenOutMoment } from "./room/landing";
import { roomAtOnceMoment } from "./room/made_over";
import { arrivedAtOnce } from "./visits/arrive";
import { doneAtOnce } from "./visits/done";

/** Every motion a player can set moments to play in: in full, or with Less motion. */
export const MOTIONS = ["full", "less"] as const satisfies readonly string[];

/** A motion a player sets, such as "less". */
export type Motion = (typeof MOTIONS)[number];

/** Returns the moment a tap's change plays as with Less motion, from the stage as the tap landed, at a feel. */
export function lessMomentOf(
  change: Change,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  switch (change.kind) {
    case "wear": {
      const { slot, was, is } = change;
      if (is !== undefined) {
        return wornAtOnce(
          `${slot}-on`,
          change.wishes.ticked.length > 0,
          stage,
          feel,
        );
      }
      return was === undefined
        ? stillMoment(stage.is, feel)
        : stillMoment(stage.is, feel, `${slot}-off`);
    }
    case "cling":
      return change.on
        ? wornAtOnce("cling", change.wishes.ticked.length > 0, stage, feel)
        : stillMoment(stage.is, feel, "cling-off");
    case "shake": {
      const draft = new MomentDraft(stage.is, feel);
      shakenOff(draft, stage, feel);
      return draft.finish();
    }
    case "dye":
    case "pattern":
    case "cut":
      return stillMoment(stage.is, feel, change.kind);
    case "charge":
      return stage.held === undefined
        ? stillMoment(stage.is, feel, chargeSound(change.was, change.is))
        : letGoAtOnce(stage, feel);
    case "hold":
      return calmHoldMoment(change.from, stage, feel);
    case "letGo":
      return letGoAtOnce(stage, feel);
    case "hop": {
      const draft = faceFor(stage, "happy", feel.hopMs, feel).plays(
        feel.hopMs,
        "hop",
      );
      stopsCharging(draft, stage);
      return draft.finish();
    }
    case "refused":
      return change.refusal.why === "albumFull"
        ? stillMoment(stage.is, feel, "miss")
        : faceFor(stage, "blink", feel.refusalBlinkMs, feel)
            .plays(0, "miss")
            .finish();
    case "picture":
      return faceFor(stage, "happy", feel.pictureHappyMs, feel)
        .plays(0, "shutter")
        .plays(feel.flashMs, "print")
        .finish();
    case "look":
      return stillMoment(stage.is, feel, MADE_OVER_SOUNDS[change.how]);
    case "backdrop":
      return stillMoment(stage.is, feel, "backdrop");
    case "kept":
      return stillMoment(stage.is, feel, "save");
    case "deleted":
      return stillMoment(stage.is, feel, "delete");
    case "place":
      return change.is === undefined
        ? takenOutMoment(change.spot, stage, feel)
        : placedAtOnce(
            change.spot,
            change.wishes.ticked.length > 0,
            stage,
            feel,
          );
    case "tint":
      return stillMoment(stage.is, feel, "dye");
    case "decor":
      return roomAtOnceMoment(change.how, stage, feel);
    case "answer":
      return answeredAtOnce(change, stage, feel);
    case "dressedUp":
      return stillMoment(stage.is, feel, "door");
    case "shelf":
      return stillMoment(stage.is, feel, "tab");
    case "moved":
      return stillMoment(stage.is, feel, movedSound(change));
    case "unshown":
    case "welcomed":
      return stillMoment(stage.is, feel);
    case "begin":
      return arrivedAtOnce(change, stage, feel);
    case "judged":
      return doneAtOnce(change, stage, feel);
  }
}

/**
 * Returns the sound a move to another place makes, as the design's act()
 * cues it: the house's as the house card opens, a door's into a room, a
 * button's from the card anywhere else, and none for any other move.
 */
function movedSound({
  from,
  to,
}: Extract<Change, { readonly kind: "moved" }>): SoundName | undefined {
  if (to.kind === "houseCard") return "house";
  if (to.kind === "room") return "door";
  return from.kind === "houseCard" ? "button" : undefined;
}

/** Returns a moment being written in which the eyes make a face for a while, nothing moving. */
function faceFor(
  stage: StageAtTap,
  face: Face,
  ms: number,
  feel: FeelTuning,
): MomentDraft {
  return new MomentDraft(stage.is, feel).face(0, face).face(ms, "rest");
}

/** Returns the moment a finger lifts from the fuzzball in with Less motion: the fur at the level the hold reached at once, its sounds as in Full motion. */
function letGoAtOnce(stage: StageAtTap, feel: FeelTuning): Moment {
  const draft = new MomentDraft(stage.is, feel);
  letGoSounds(draft, stage);
  return draft.finish();
}
