import { svgOf } from "@fz/phaser/shapes";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { designPalette } from "../../testing/design_palette";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { pictureOf } from "../art/drawing";
import { cutaway, frontDoor } from "../art/house_card";
import { ROOM_ART } from "../art/room/room_art";
import { berryInks } from "../colors/dyes";
import { threadOf } from "../colors/thread";
import { FEEL } from "../moment/feel";
import { roomDrawing, stageDrawing } from "../stage/stage_drawing";
import {
  cutawayPicture,
  doorPicture,
  dressedPicture,
  houseThread,
  roomPicture,
} from "./house_pictures";
import { CUTAWAY_BOX, CUTAWAY_PLACE } from "./house_places";

/** The design's dark palette, as the house card is drawn in its mock. */
const PALETTE = designPalette("dark");

/** Returns the house's drawing of a room thing. */
const artOf = (id: keyof typeof ROOM_ART): (typeof ROOM_ART)[typeof id] =>
  ROOM_ART[id];

/** A fuzzball in a crown, standing in the parlor. */
const IN_THE_PARLOR = lookOf({ hat: "crown", backdrop: "room:parlor" });

describe("cutawayPicture", () => {
  it("draws the cutaway about the tiles where the card lays them, its box the cutaway's", () => {
    expect(cutawayPicture(PALETTE)).toEqual({
      ...CUTAWAY_BOX,
      commands: cutaway(PALETTE, CUTAWAY_PLACE),
    });
  });
});

describe("roomPicture", () => {
  it("draws a room whole as it is decorated", () => {
    const decor = NEW_HOUSE.bedroom;

    expect(roomPicture(decor, PALETTE, artOf)).toEqual(
      pictureOf([0, 0, 200], roomDrawing(decor, PALETTE, artOf)),
    );
  });

  it("draws a lamp's light where the room keeps it lit", () => {
    const unlit = decorOf({
      walls: "paint",
      floor: "boards",
      above: "pendant",
    });
    const lit = decorOf({
      walls: "paint",
      floor: "boards",
      above: { id: "pendant", lit: true },
    });

    expect(svgOf(roomPicture(lit, PALETTE, artOf))).not.toBe(
      svgOf(roomPicture(unlit, PALETTE, artOf)),
    );
  });
});

describe("dressedPicture", () => {
  it("draws the fuzzball at rest as it is dressed, on its backdrop", () => {
    const look = lookOf({ hat: "crown", backdrop: "party" });

    expect(dressedPicture(look, NEW_HOUSE, PALETTE, FEEL, undefined)).toEqual(
      pictureOf(
        [0, 0, 200],
        stageDrawing({ kind: "look", look, house: NEW_HOUSE }, PALETTE, {
          rounding: 0,
          feel: FEEL,
        }),
      ),
    );
  });

  it("draws the fuzzball standing in the room of the house it is dressed in", () => {
    expect(
      dressedPicture(IN_THE_PARLOR, NEW_HOUSE, PALETTE, FEEL, artOf),
    ).toEqual(
      pictureOf(
        [0, 0, 200],
        stageDrawing(
          { kind: "look", look: IN_THE_PARLOR, house: NEW_HOUSE },
          PALETTE,
          { rounding: 0, feel: FEEL, roomArt: artOf },
        ),
      ),
    );
  });

  it("draws nothing for a fuzzball in a room while the house's drawings are still to come", () => {
    expect(
      dressedPicture(IN_THE_PARLOR, NEW_HOUSE, PALETTE, FEEL, undefined),
    ).toBeNull();
  });
});

describe("doorPicture", () => {
  it("draws the front door whole", () => {
    expect(doorPicture(PALETTE)).toEqual(
      pictureOf([0, 0, 200], frontDoor(PALETTE)),
    );
  });
});

describe("houseThread", () => {
  it.each(["dark", "light"] as const)(
    "sews the house card in Liana's berry in the %s palette",
    (mode) => {
      const palette = designPalette(mode);

      expect(houseThread(palette)).toEqual(threadOf(palette, berryInks(mode)));
    },
  );
});
