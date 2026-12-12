import { svgOf } from "@fz/phaser/shapes";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { referencePalette } from "../../testing/reference_palette";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { pictureOf } from "../art/drawing";
import { cutaway, doorParts, frontDoor } from "../art/house_card";
import { ROOM_ART } from "../art/room/room_art";
import { berryInks } from "../colors/dyes";
import { threadOf } from "../colors/thread";
import { FEEL } from "../moment/feel";
import { roomDrawing, stageDrawing } from "../stage/stage_drawing";
import {
  BELL_TURNS_AT,
  cutawayPicture,
  doorPicture,
  doorRing,
  dressedPicture,
  houseThread,
  ringingDoorPictures,
  roomPicture,
} from "./house_pictures";
import { CUTAWAY_BOX, CUTAWAY_PLACE } from "./house_places";

/** The design's dark palette, as the house card is drawn in its mock. */
const PALETTE = referencePalette("dark");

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

    expect(roomPicture(decor, PALETTE, ROOM_ART)).toEqual(
      pictureOf([0, 0, 200], roomDrawing(decor, PALETTE, ROOM_ART)),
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

    expect(svgOf(roomPicture(lit, PALETTE, ROOM_ART))).not.toBe(
      svgOf(roomPicture(unlit, PALETTE, ROOM_ART)),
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
      dressedPicture(IN_THE_PARLOR, NEW_HOUSE, PALETTE, FEEL, ROOM_ART),
    ).toEqual(
      pictureOf(
        [0, 0, 200],
        stageDrawing(
          { kind: "look", look: IN_THE_PARLOR, house: NEW_HOUSE },
          PALETTE,
          { rounding: 0, feel: FEEL, roomArt: ROOM_ART },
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

describe("ringingDoorPictures", () => {
  it("draws the door and its mat, the bell's hook and body, and its clapper, each a picture of the tile whole", () => {
    const { door, bell, clapper, mat } = doorParts(PALETTE);

    expect(ringingDoorPictures(PALETTE)).toEqual({
      door: pictureOf([0, 0, 200], [...door, ...mat]),
      bell: pictureOf([0, 0, 200], bell),
      clapper: pictureOf([0, 0, 200], clapper),
    });
  });
});

describe("BELL_TURNS_AT", () => {
  it("turns the bell about its crown, 150 units right of the door's middle and 112 up, as a share of the tile", () => {
    expect(BELL_TURNS_AT).toEqual({ x: 350 / 400, y: 88 / 400 });
  });
});

describe("doorRing", () => {
  it.each(["dark", "light"] as const)(
    "rings the front door's tile in its bell's Gold, rimmed in its dark shade, in the %s palette",
    (mode) => {
      const palette = referencePalette(mode);

      expect(doorRing(palette)).toEqual({
        ring: palette.dyes.gold.main,
        rim: palette.dyes.gold.dark,
      });
    },
  );
});

describe("houseThread", () => {
  it.each(["dark", "light"] as const)(
    "sews the house card in Liana's berry in the %s palette",
    (mode) => {
      const palette = referencePalette(mode);

      expect(houseThread(palette)).toEqual(threadOf(palette, berryInks(mode)));
    },
  );
});
