// A new dye or pattern on the fur, as the sketch's dye() plays it: soaking
// up from below the fuzzball to above it, the eyes following it up and the
// fur swelling a little, then the eyes blinking as the fur wobbles; and a
// thing worn or a clinger dyed, as its swatch's pulse() plays one, swelling
// and wobbling back.

import type { WornSlot } from "../../../rules/catalog/slots";
import { KeysDraft, MomentDraft, type StageAtTap } from "../build";
import type { FeelTuning } from "../feel";
import { AT_REST, type Moment } from "../moment";
import type { SoundName } from "../../sounds/sounds";

/** Returns the moment a new dye or pattern soaks up the fur in, sounding as it starts. */
export function soakMoment(
  stage: StageAtTap,
  feel: FeelTuning,
  sound: Extract<SoundName, "dye" | "pattern">,
): Moment {
  const draft = new MomentDraft(stage.was, feel).plays(0, sound);
  const ms = feel.dyeMs;
  draft.soak(
    stage.is.look,
    new KeysDraft()
      .jump(0, feel.soakFromY)
      .move(0, ms, feel.soakToY, "inOut")
      .keys(),
  );
  draft
    .gaze(0, 0, 0, feel.soakGazeFrom, "linear")
    .gaze(0, ms, 0, feel.soakGazeTo, "linear")
    .gaze(ms, 0, 0, 0, "linear");
  draft.body
    .of("squash")
    .move(0, ms, 1 + feel.soakSwell, "bump")
    .move(ms, ms, 1 + feel.soakedSquash, "wobble");
  draft.show(ms, stage.is);
  draft.face(ms, "blink").face(feel.soakedBlinkUntil * ms, "rest");
  return draft.finish();
}

/**
 * Returns the moment a thing worn in a slot, or the clinger that stuck
 * last, is dyed in.
 *
 * @throws {RangeError} for the clingers of a look that wears none.
 */
export function dyedMoment(
  part: WornSlot | "clingers",
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel).plays(0, "dye");
  const track =
    part === "clingers"
      ? draft.clinger(stage.is.look.clingers.length - 1)
      : draft.worn(part);
  track
    .of("scale")
    .move(0, feel.dyedMs, AT_REST.scale + feel.dyedSwell, "wobble");
  return draft.finish();
}
