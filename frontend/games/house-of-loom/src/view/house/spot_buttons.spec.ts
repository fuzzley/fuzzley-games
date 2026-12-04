import { recordOf } from "@fz/core/records";
import type { Area } from "@fz/phaser/shapes";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { pressedSpots, spotButtons } from "./spot_buttons";

/** The stage, in CSS pixels. */
const STAGE: Area = { x: 10, y: 20, width: 200, height: 200 };

/** Returns every spot's box as one box, the stage's or the one given, but the spots given. */
function spotsOf(
  given: Partial<Record<SpotId, Area>>,
  rest: Area = STAGE,
): Readonly<Record<SpotId, Area>> {
  return recordOf(SPOT_IDS, (spot) => given[spot] ?? rest);
}

describe("pressedSpots", () => {
  /** A bath with a sofa and a rug, which answer a tap, on walls and a floor, which don't. */
  const BATH = decorOf({
    walls: "dots",
    floor: "mat",
    big: "sofa",
    rug: "braided",
  });

  it("presses every spot of a room being decorated, back to front", () => {
    const on = {
      kind: "room",
      room: "bath",
      decor: BATH,
      look: lookOf({}),
    } as const;

    expect(pressedSpots(on)).toEqual({ decor: BATH, spots: SPOT_IDS });
  });

  it("presses each spot whose thing answers a tap in the room a look stands in, in the dressing room, back to front", () => {
    const on = {
      kind: "look",
      look: lookOf({ backdrop: "room:bath" }),
      house: { ...NEW_HOUSE, bath: BATH },
    } as const;

    expect(pressedSpots(on)).toEqual({ decor: BATH, spots: ["rug", "big"] });
  });

  it("presses none on a backdrop of the wardrobe's", () => {
    const on = {
      kind: "look",
      look: lookOf({ backdrop: "space" }),
      house: NEW_HOUSE,
    } as const;

    expect(pressedSpots(on)).toBeNull();
  });
});

describe("spotButtons", () => {
  it("keeps a spot's box as it is where it is a finger's tap or more", () => {
    const rug: Area = { x: 50, y: 150, width: 100, height: 50 };

    expect(spotButtons(spotsOf({ rug }), STAGE).rug).toEqual(rug);
  });

  it("grows a small spot to a finger's tap about its middle", () => {
    const above: Area = { x: 90, y: 80, width: 40, height: 30 };

    expect(spotButtons(spotsOf({ above }), STAGE).above).toEqual({
      x: 88,
      y: 73,
      width: 44,
      height: 44,
    });
  });

  it("keeps a spot grown at the stage's edge on the stage", () => {
    const corner: Area = { x: 180, y: 20, width: 30, height: 20 };

    expect(spotButtons(spotsOf({ corner }), STAGE).corner).toEqual({
      x: 166,
      y: 20,
      width: 44,
      height: 44,
    });
  });

  it("grows a spot no larger than a stage smaller than a finger's tap", () => {
    const stage: Area = { x: 10, y: 20, width: 40, height: 30 };
    const small: Area = { x: 20, y: 25, width: 20, height: 20 };

    expect(
      spotButtons(spotsOf({ window: small }, stage), stage).window,
    ).toEqual(stage);
  });
});
