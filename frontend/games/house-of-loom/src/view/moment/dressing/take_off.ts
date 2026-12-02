// A thing taken off, as the sketch's takeOff() plays it: lifted off the
// fuzzball, swelling a little, the eyes on it and the fur under a hat
// springing up, then flown home to its tile, shrinking, turning and fading,
// the fur swelling as it lets go and the eyes blinking.

import type { WornSlot } from "../../../rules/catalog/slots";
import type { Worn } from "../../../rules/look/look";
import { MomentDraft, type StageAtTap, TrackDraft } from "../build";
import { eased } from "../easing";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";
import { gazeAt, wornAt } from "./places";

/**
 * Returns the moment a thing is taken off in: lifted, then flown home to
 * the tapped tile, or, with no tile to fly to, gone as it lifts.
 */
export function takeOffMoment(
  slot: WornSlot,
  thing: Worn,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.was, feel).plays(0, `${slot}-off`);
  const offAt = feel.liftMs;
  const [x, y] = wornAt(thing);
  const worn = draft.worn(slot);
  worn.of("y").move(0, offAt, -feel.liftHeight, "out").jump(offAt, 0);
  worn
    .of("scale")
    .move(0, offAt, 1 + feel.liftSwell, "out")
    .jump(offAt, 1);
  draft.unpress(0, offAt);
  const [gazeX, gazeY] = gazeAt([x, y - feel.liftGlanceAbove], feel);
  draft.gaze(0, 0, gazeX, gazeY, "linear").gaze(offAt, 0, 0, 0, "linear");
  draft.show(offAt, stage.is);
  draft.body
    .of("squash")
    .move(offAt, feel.offSettleMs, 1 + feel.offSquash, "wobble");
  draft.face(offAt, "blink").face(offAt + feel.blinkMs, "rest");
  const { tile } = stage;
  if (tile !== undefined) {
    const ms = feel.flyBackMs;
    const home = new TrackDraft();
    home
      .of("x")
      .jump(offAt, 0)
      .move(offAt, ms, tile[0] - x, "in");
    home
      .of("y")
      .jump(offAt, -feel.liftHeight)
      .move(offAt, ms, tile[1] - y, "in");
    home
      .of("scale")
      .jump(offAt, 1 + feel.liftSwell)
      .move(offAt, ms, feel.flyFrom, "in");
    home.of("turn").move(offAt, ms, feel.flyHomeTurn, "in");
    home
      .of("fade")
      .trace(offAt, offAt + ms, (at) =>
        eased("in", eased("in", (at - offAt) / ms)),
      );
    draft.fly(thing, offAt, offAt + ms, home.track());
  }
  return draft.finish();
}
