import { type Cake, PLAIN_CAKE } from "../../testing/made_up/cake";
import { deleteLook, keepLook, newestFirst } from "./kept_looks";

/** A cake with a candle on top. */
const CANDLE: Cake = { ...PLAIN_CAKE, topper: { id: "candle" } };

/** A lemon cake with a bow. */
const BOW: Cake = { ...PLAIN_CAKE, flavor: "lemon", ribbon: { id: "bow" } };

/** An album of 3 cakes, oldest first. */
const ALBUM: readonly Cake[] = [PLAIN_CAKE, CANDLE, BOW];

describe("keepLook", () => {
  it("keeps a look as the album's newest", () => {
    const kept = keepLook([PLAIN_CAKE, CANDLE], BOW, 3);

    expect(kept).toStrictEqual(ALBUM);
  });

  it("keeps a look in an empty album", () => {
    const kept = keepLook([], CANDLE, 3);

    expect(kept).toStrictEqual([CANDLE]);
  });

  it("refuses a look where the album holds the most it may", () => {
    const kept = keepLook(ALBUM, CANDLE, 3);

    expect(kept).toBeNull();
  });

  it("refuses a look where the album holds more than the most it may", () => {
    const kept = keepLook(ALBUM, CANDLE, 2);

    expect(kept).toBeNull();
  });

  it("leaves the album it is handed as it was", () => {
    const album = [PLAIN_CAKE];

    keepLook(album, CANDLE, 3);

    expect(album).toStrictEqual([PLAIN_CAKE]);
  });
});

describe("deleteLook", () => {
  it("deletes the look at a place in the album, keeping the rest in order", () => {
    const left = deleteLook(ALBUM, 1);

    expect(left).toStrictEqual([PLAIN_CAKE, BOW]);
  });

  it("deletes the album's oldest look", () => {
    const left = deleteLook(ALBUM, 0);

    expect(left).toStrictEqual([CANDLE, BOW]);
  });

  it("deletes the album's newest look", () => {
    const left = deleteLook(ALBUM, 2);

    expect(left).toStrictEqual([PLAIN_CAKE, CANDLE]);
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
      { look: BOW, at: 2 },
      { look: CANDLE, at: 1 },
      { look: PLAIN_CAKE, at: 0 },
    ]);
  });

  it("returns none for an empty album", () => {
    expect(newestFirst([])).toStrictEqual([]);
  });
});
