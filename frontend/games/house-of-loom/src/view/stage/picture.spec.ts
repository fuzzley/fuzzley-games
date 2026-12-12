import { NEW_HOUSE } from "../../rules/house/new_house";
import { referencePalette } from "../../testing/reference_palette";
import { lookOf } from "../../testing/looks";
import { pictureOf } from "../art/drawing";
import { ROOM_ART } from "../art/room/room_art";
import { WHOLE_VIEW } from "../art/room/plan";
import { FEEL } from "../moment/feel";
import { PICTURE_SIDE, yourPicture } from "./picture";
import { stageDrawing } from "./stage_drawing";
import type { OnStage } from "./stage_view";

/** The design's light palette, as the picture is drawn in its mock. */
const PALETTE = referencePalette("light");

/** A coral fuzzball in a sun hat, on the beach. */
const BEACH: OnStage = {
  kind: "look",
  look: lookOf({ dye: "coral", hat: "sunHat", backdrop: "beach" }),
  house: NEW_HOUSE,
};

/** The same fuzzball, standing in the parlor. */
const IN_THE_PARLOR: OnStage = {
  ...BEACH,
  look: lookOf({ dye: "coral", hat: "sunHat", backdrop: "room:parlor" }),
};

/** The parlor being decorated, the fuzzball standing small in it. */
const DECORATING: OnStage = {
  kind: "room",
  room: "parlor",
  decor: NEW_HOUSE.parlor,
  look: BEACH.look,
};

describe("PICTURE_SIDE", () => {
  it("is the design's 600 pixels", () => {
    expect(PICTURE_SIDE).toBe(600);
  });
});

describe("yourPicture", () => {
  it("draws the stage at rest, the fuzzball happy on its backdrop, its corners square", () => {
    expect(yourPicture(BEACH, PALETTE, FEEL, undefined)).toEqual(
      pictureOf(
        WHOLE_VIEW,
        stageDrawing(BEACH, PALETTE, {
          rounding: 0,
          feel: FEEL,
          face: "happy",
        }),
      ),
    );
  });

  it.each([
    ["dressed in the room it stands in", IN_THE_PARLOR],
    ["standing small in the room being decorated", DECORATING],
  ])("draws the fuzzball %s", (_, on) => {
    expect(yourPicture(on, PALETTE, FEEL, ROOM_ART)).toEqual(
      pictureOf(
        WHOLE_VIEW,
        stageDrawing(on, PALETTE, {
          rounding: 0,
          feel: FEEL,
          face: "happy",
          roomArt: ROOM_ART,
        }),
      ),
    );
  });

  it.each([IN_THE_PARLOR, DECORATING])(
    "can't draw a room without the house's drawings",
    (on) => {
      expect(() => yourPicture(on, PALETTE, FEEL, undefined)).toThrow(
        RangeError,
      );
    },
  );
});
