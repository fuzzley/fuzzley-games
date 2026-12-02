import { isRecord } from "@fz/core/json";
import { designExport, isFunction } from "../../testing/design_files";
import { DOOR_MAT } from "../art/house_card";
import {
  CUTAWAY_BOX,
  CUTAWAY_PLACE,
  HOUSE_PLACES,
  HOUSE_TILES,
  type HousePlace,
  MAT_ON_DOOR,
  NAME_REACH,
  TILE_ROUNDING,
} from "./house_places";

/** What each of the design's house card's taps goes to, by the place whose tile it is. */
const ACTS = {
  loomRoom: "room:loomRoom",
  guestRoom: "room:guestRoom",
  bedroom: "room:bedroom",
  dressingRoom: "card:dress",
  bath: "room:bath",
  parlor: "room:parlor",
  frontDoor: "requests",
  kitchen: "room:kitchen",
} as const satisfies Readonly<Record<HousePlace, string>>;

/** Where the design's phone lays the cutaway's corner: the card's tiles 20 in from its edge at 20, 14 inside the eaves, and the top floor's at 260, 34 under the ridge. */
const PHONE_CUTAWAY = { x: 20 + 20 - 14, y: 260 - 34 } as const;

/** Returns the place a tap lands on the design's phone's house card, by its act, and where. */
async function phoneHits(): Promise<
  ReadonlyMap<string, Readonly<Record<string, unknown>>>
> {
  const screens = await designExport("mocks/stories.mjs", "SCREENS");
  const roomOf = await designExport("sketch/room/game.mjs", "roomOf");
  const drawScreen = await designExport("sketch/room/screen.mjs", "drawScreen");
  const story = isRecord(screens) ? screens["house-phone-dark"] : undefined;
  if (!isFunction(story) || !isFunction(roomOf) || !isFunction(drawScreen)) {
    throw new TypeError("The design draws no house-phone-dark screen.");
  }
  const drawn = drawScreen(roomOf(story(), 1000));
  const hits = isRecord(drawn) ? drawn["hits"] : undefined;
  if (!Array.isArray(hits)) throw new TypeError("The screen gave no hits.");
  return new Map(
    hits.filter(isRecord).map((hit) => [String(hit["act"]), hit] as const),
  );
}

describe("HOUSE_TILES", () => {
  it.each(HOUSE_PLACES)(
    "lays the %s's tile where the design's phone lays it in its cutaway",
    async (place) => {
      const hit = (await phoneHits()).get(ACTS[place]);
      const { picture } = HOUSE_TILES[place];

      expect(picture).toEqual({
        x: Number(hit?.["x"]) - PHONE_CUTAWAY.x,
        y: Number(hit?.["y"]) - PHONE_CUTAWAY.y,
        width: CUTAWAY_PLACE.size,
        height: CUTAWAY_PLACE.size,
      });
    },
  );

  it.each(HOUSE_PLACES)(
    "reaches the %s's tile down over its name, as tall as the design's or taller",
    async (place) => {
      const hit = (await phoneHits()).get(ACTS[place]);
      const { tile, picture } = HOUSE_TILES[place];

      expect([tile.x, tile.y, tile.width]).toEqual([
        picture.x,
        picture.y,
        picture.width,
      ]);
      expect(tile.height).toBeGreaterThanOrEqual(Number(hit?.["h"]));
    },
  );

  it("lays no tile over another's, nor past the cutaway's walls", () => {
    const tiles = HOUSE_PLACES.map((place) => HOUSE_TILES[place].tile);
    const overlapping = tiles.filter((a, i) =>
      tiles.some(
        (b, j) =>
          i !== j &&
          a.x < b.x + b.width &&
          b.x < a.x + a.width &&
          a.y < b.y + b.height &&
          b.y < a.y + a.height,
      ),
    );

    expect(overlapping).toEqual([]);
    expect(
      tiles.every(
        (tile) =>
          tile.x >= 0 &&
          tile.x + tile.width <= CUTAWAY_BOX.width &&
          tile.y + tile.height <= CUTAWAY_BOX.height,
      ),
    ).toBe(true);
  });
});

describe("CUTAWAY_BOX", () => {
  it("reaches from eave to eave and from the ridge to the walls' foot, as the design's phone draws them", () => {
    expect(CUTAWAY_BOX).toEqual({ width: 338, height: 414 });
  });
});

describe("TILE_ROUNDING", () => {
  it("rounds a tile's picture 10 of the cutaway's units on its side of 98, as the design's card does", () => {
    expect(TILE_ROUNDING).toBe(10 / 98);
  });
});

describe("NAME_REACH", () => {
  it("lets a tile's name reach half the gap of 8 past its picture of 98 each side", () => {
    expect(NAME_REACH).toBe(4 / 98);
  });
});

describe("MAT_ON_DOOR", () => {
  it("lies on the door's picture where the door's mat is drawn", () => {
    const side = 400;

    expect({
      x: MAT_ON_DOOR.x * side - side / 2,
      y: MAT_ON_DOOR.y * side - side / 2,
      width: MAT_ON_DOOR.width * side,
      height: MAT_ON_DOOR.height * side,
    }).toEqual(DOOR_MAT);
  });
});
