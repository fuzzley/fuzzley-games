import { recordOf } from "@fz/core/records";
import type { Area } from "@fz/phaser/shapes";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import { spotButtons } from "./spot_buttons";

/** The stage, in CSS pixels. */
const STAGE: Area = { x: 10, y: 20, width: 200, height: 200 };

/** Returns every spot's box as one box, but the spots given. */
function spotsOf(
  given: Partial<Record<SpotId, Area>>,
): Readonly<Record<SpotId, Area>> {
  return recordOf(SPOT_IDS, (spot) => given[spot] ?? STAGE);
}

describe("spotButtons", () => {
  it("keeps a spot's box as it is where it is a finger's tap or more", () => {
    const rug: Area = { x: 50, y: 150, width: 100, height: 50 };

    expect(spotButtons(spotsOf({ rug }), STAGE, 44).rug).toEqual(rug);
  });

  it("grows a small spot to a finger's tap about its middle", () => {
    const above: Area = { x: 90, y: 80, width: 40, height: 30 };

    expect(spotButtons(spotsOf({ above }), STAGE, 44).above).toEqual({
      x: 88,
      y: 73,
      width: 44,
      height: 44,
    });
  });

  it("keeps a spot grown at the stage's edge on the stage", () => {
    const corner: Area = { x: 180, y: 20, width: 30, height: 20 };

    expect(spotButtons(spotsOf({ corner }), STAGE, 44).corner).toEqual({
      x: 166,
      y: 20,
      width: 44,
      height: 44,
    });
  });

  it("grows a spot no larger than the stage", () => {
    const small: Area = { x: 100, y: 100, width: 20, height: 20 };

    expect(spotButtons(spotsOf({ window: small }), STAGE, 400).window).toEqual(
      STAGE,
    );
  });
});
