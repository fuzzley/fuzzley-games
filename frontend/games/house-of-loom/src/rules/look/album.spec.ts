import { lookOf } from "../../testing/looks";
import { ALBUM_MOST, readAlbum, savedAlbumOf } from "./album";
import { BARE } from "./look";

/** A look kept first, in a beanie in a room. */
const BEANIE = lookOf({ hat: "beanie", backdrop: "room:parlor" });

/** A look kept next, gold in a crown with a star stuck in. */
const CROWN = lookOf({ dye: "gold", hat: "crown", clingers: ["star"] });

/** Returns a value as storage hands it back: written as JSON, and read. */
function asStored(value: object): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe("readAlbum", () => {
  it("reads back the looks kept, oldest first, as storage kept them", () => {
    expect(readAlbum(asStored(savedAlbumOf([BEANIE, CROWN])))).toEqual([
      BEANIE,
      CROWN,
    ]);
  });

  it.each([null, [], "album", { looks: "many" }])(
    "reads no looks from %j",
    (value) => {
      expect(readAlbum(value)).toEqual([]);
    },
  );

  it("drops a value that is no look's record, keeping the rest in order", () => {
    expect(readAlbum({ looks: [BEANIE, 3, null, CROWN] })).toEqual([
      BEANIE,
      CROWN,
    ]);
  });

  it("reads each look as a look is read, a part it can't trust dropped", () => {
    expect(readAlbum({ looks: [{ hat: { id: "nothingSuch" } }] })).toEqual([
      BARE,
    ]);
  });

  it("keeps no more than the most the album keeps, the oldest", () => {
    const looks = [...Array.from({ length: ALBUM_MOST }, () => BEANIE), CROWN];

    expect(readAlbum({ looks })).toEqual(looks.slice(0, ALBUM_MOST));
  });
});
