import { lookOf } from "../../testing/looks";
import {
  ALBUM_MOST,
  deleteLook,
  keepLook,
  newestFirst,
  readAlbum,
  savedAlbumOf,
} from "./album";
import { BARE, type Look } from "./look";

/** A look kept first, in a beanie in a room. */
const BEANIE = lookOf({ hat: "beanie", backdrop: "room:parlor" });

/** A look kept next, gold in a crown with a star stuck in. */
const CROWN = lookOf({ dye: "gold", hat: "crown", clingers: ["star"] });

/** An album of 3 looks, oldest first. */
const ALBUM: readonly Look[] = [BARE, BEANIE, CROWN];

/** Returns a value as storage hands it back: written as JSON, and read. */
function asStored(value: object): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe("keepLook", () => {
  it("keeps a look as the album's newest", () => {
    const kept = keepLook([BARE, BEANIE], CROWN, 3);

    expect(kept).toStrictEqual(ALBUM);
  });

  it("keeps a look in an empty album", () => {
    const kept = keepLook([], BEANIE, 3);

    expect(kept).toStrictEqual([BEANIE]);
  });

  it("refuses a look where the album holds the most it may", () => {
    const kept = keepLook(ALBUM, BEANIE, 3);

    expect(kept).toBeNull();
  });

  it("refuses a look where the album holds more than the most it may", () => {
    const kept = keepLook(ALBUM, BEANIE, 2);

    expect(kept).toBeNull();
  });

  it("leaves the album it is handed as it was", () => {
    const album = [BARE];

    keepLook(album, BEANIE, 3);

    expect(album).toStrictEqual([BARE]);
  });
});

describe("deleteLook", () => {
  it("deletes the look at a place in the album, keeping the rest in order", () => {
    const left = deleteLook(ALBUM, 1);

    expect(left).toStrictEqual([BARE, CROWN]);
  });

  it("deletes the album's oldest look", () => {
    const left = deleteLook(ALBUM, 0);

    expect(left).toStrictEqual([BEANIE, CROWN]);
  });

  it("deletes the album's newest look", () => {
    const left = deleteLook(ALBUM, 2);

    expect(left).toStrictEqual([BARE, BEANIE]);
  });

  it.each([-1, 3, 0.5])(
    "does nothing for %s, a place the album has no look at",
    (at) => {
      expect(deleteLook(ALBUM, at)).toBeNull();
    },
  );

  it("leaves the album it is handed as it was", () => {
    const album = [...ALBUM];

    deleteLook(album, 0);

    expect(album).toStrictEqual(ALBUM);
  });
});

describe("newestFirst", () => {
  it("returns the album's looks newest first, each with its place in the album", () => {
    expect(newestFirst(ALBUM)).toStrictEqual([
      { look: CROWN, at: 2 },
      { look: BEANIE, at: 1 },
      { look: BARE, at: 0 },
    ]);
  });

  it("returns none for an empty album", () => {
    expect(newestFirst([])).toStrictEqual([]);
  });
});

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
