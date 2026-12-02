import { designPalette } from "../../testing/design_palette";
import { decorOf } from "../../testing/rooms";
import { ROOM_ART } from "../art/room/room_art";
import { platedPicture } from "../art/plates";
import { roomTileKey, roomTilePicture } from "./room_tiles";

/** The design's dark palette. */
const PALETTE = designPalette("dark");

/** A room with a braided rug dyed Coral. */
const CORAL_RUG = decorOf({
  walls: "paint",
  floor: "boards",
  rug: { id: "braided", dye: "coral" },
});

describe("roomTileKey", () => {
  it("keys a thing's tile by the dye the room shows it in", () => {
    expect(roomTileKey("braided", CORAL_RUG)).toBe("roomThing:braided coral");
  });

  it("keys a thing not in its spot by its own dye", () => {
    expect(roomTileKey("runner", CORAL_RUG)).toBe("roomThing:runner blue");
  });
});

describe("roomTilePicture", () => {
  it("draws a thing on its plate in the dye the room shows it in", () => {
    expect(
      roomTilePicture("braided", CORAL_RUG, PALETTE, (id) => ROOM_ART[id]),
    ).toEqual(platedPicture(ROOM_ART.braided, PALETTE.dyes.coral, PALETTE));
  });

  it("draws a thing in its own dye where the room holds another in its spot", () => {
    expect(
      roomTilePicture("runner", CORAL_RUG, PALETTE, (id) => ROOM_ART[id]),
    ).toEqual(platedPicture(ROOM_ART.runner, PALETTE.dyes.blue, PALETTE));
  });
});
