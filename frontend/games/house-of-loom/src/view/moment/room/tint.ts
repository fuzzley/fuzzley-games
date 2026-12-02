// A room thing dyed, as the sketch's tint() plays it: walls, a floor or a
// rug blinking back from a little shown, and anything else swelling and
// wobbling back, each about its middle, sounding as the swatch is tapped.

import type { SpotId } from "../../../rules/catalog/spots";
import { MomentDraft, type StageAtTap } from "../build";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";
import { liesFlat } from "./landing";

/** Returns the moment a spot's thing takes a new dye in, the room showing it dyed from the tap. */
export function tintMoment(
  spot: SpotId,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel).plays(0, "dye");
  const track = draft.spot(spot, "middle");
  if (liesFlat(spot)) {
    track
      .of("fade")
      .jump(0, 1 - feel.tintBlinkFrom)
      .move(0, feel.tintBlinkMs, 0, "out");
  } else {
    track.of("scale").move(0, feel.tintMs, 1 + feel.tintSwell, "wobble");
  }
  return draft.finish();
}
