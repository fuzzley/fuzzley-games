import {
  ROOM_THING_IDS,
  type RoomThingId,
} from "../../rules/catalog/room_things";
import { decorOf } from "../../testing/rooms";
import type { ShelfTile, ThingTile } from "../shelves/shelf.component";
import { roomTileTap, roomTilesOf } from "./room_tiles";

/** A room with a braided rug, its corner bare. */
const DECOR = decorOf({ walls: "paint", floor: "boards", rug: "braided" });

/** Every room thing but the flower rug, a gift to come. */
const OWNED: ReadonlySet<RoomThingId> = new Set(
  ROOM_THING_IDS.filter((id) => id !== "flowerRug"),
);

/** Returns the things' tiles of a shelf, Nothing left out. */
function thingsOf(
  tiles: readonly ShelfTile<RoomThingId>[],
): ThingTile<RoomThingId>[] {
  return tiles.filter(
    (tile): tile is ThingTile<RoomThingId> => tile.kind === "thing",
  );
}

describe("roomTilesOf", () => {
  it("leads a spot that may be bare with Nothing, then its things in the catalog's order, the one in it worn", () => {
    const tiles = roomTilesOf("rug", {
      decor: DECOR,
      owned: OWNED,
      marked: false,
    });

    expect([
      tiles[0],
      thingsOf(tiles).map(({ name, worn }) => [name, worn]),
    ]).toEqual([
      { kind: "nothing", worn: false },
      [
        ["Round rug", false],
        ["Braided rug", true],
        ["Striped runner", false],
        ["Star rug", false],
        ["Flower rug", false],
        ["Patchwork rug", false],
        ["Shaggy rug", false],
      ],
    ]);
  });

  it("wears Nothing where the spot is bare", () => {
    expect(
      roomTilesOf("corner", { decor: DECOR, owned: OWNED, marked: false })[0],
    ).toEqual({ kind: "nothing", worn: true });
  });

  it("offers no Nothing for the walls, which must hold something", () => {
    expect(
      roomTilesOf("walls", { decor: DECOR, owned: OWNED, marked: false }).map(
        (tile) => tile.kind,
      ),
    ).not.toContain("nothing");
  });

  it("locks a thing the player doesn't own yet", () => {
    expect(
      thingsOf(
        roomTilesOf("rug", { decor: DECOR, owned: OWNED, marked: false }),
      )
        .filter(({ locked }) => locked)
        .map(({ id }) => id),
    ).toEqual(["flowerRug"]);
  });

  it("marks each thing's styles while a guest stays", () => {
    const braided = roomTilesOf("rug", {
      decor: DECOR,
      owned: OWNED,
      marked: true,
    }).find((tile) => tile.kind === "thing" && tile.id === "braided");

    expect(braided).toMatchObject({
      marks: [{ icon: "style-garden", word: "Garden" }],
    });
  });
});

describe("roomTileTap", () => {
  it("puts a thing in its spot at its tile", () => {
    expect(roomTileTap("runner")).toEqual({ kind: "roomThing", id: "runner" });
  });

  it("empties the spot at Nothing", () => {
    expect(roomTileTap(null)).toEqual({ kind: "nothing" });
  });

  it("plays nothing for a tile a room's shelf doesn't show", () => {
    expect(roomTileTap("crown")).toBeNull();
  });
});
