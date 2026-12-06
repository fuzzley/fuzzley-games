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

/** Where the phone layout places the cutaway's corner: the card's tiles 20 in from its edge at 20, 14 inside the eaves, and the top floor's at 260, 34 under the ridge. */
const PHONE_CUTAWAY = { x: 20 + 20 - 14, y: 260 - 34 } as const;

/** Pinned phone house-card hit rectangles, by place. */
const PHONE_HITS = {
  loomRoom: { x: 93, y: 260, h: 118 },
  guestRoom: { x: 199, y: 260, h: 118 },
  bedroom: { x: 40, y: 390, h: 118 },
  dressingRoom: { x: 146, y: 390, h: 118 },
  bath: { x: 252, y: 390, h: 118 },
  parlor: { x: 40, y: 512, h: 118 },
  frontDoor: { x: 146, y: 512, h: 118 },
  kitchen: { x: 252, y: 512, h: 118 },
} as const satisfies Readonly<
  Record<
    HousePlace,
    { readonly x: number; readonly y: number; readonly h: number }
  >
>;

describe("HOUSE_TILES", () => {
  it.each(HOUSE_PLACES)(
    "lays the %s's tile at its pinned cutaway place, as wide as its picture",
    (place) => {
      const hit = PHONE_HITS[place];
      const { x, y, width } = HOUSE_TILES[place];

      expect({ x, y, width }).toEqual({
        x: hit.x - PHONE_CUTAWAY.x,
        y: hit.y - PHONE_CUTAWAY.y,
        width: CUTAWAY_PLACE.size,
      });
    },
  );

  it.each(HOUSE_PLACES)(
    "reaches the %s's tile down past its picture over its name, at least as tall as its phone hit box",
    (place) => {
      const hit = PHONE_HITS[place];
      const { height } = HOUSE_TILES[place];

      expect(height).toBeGreaterThan(CUTAWAY_PLACE.size);
      expect(height).toBeGreaterThanOrEqual(hit.h);
    },
  );

  it("lays no tile over another's, nor past the cutaway's walls", () => {
    const tiles = HOUSE_PLACES.map((place) => HOUSE_TILES[place]);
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
  it("reaches from eave to eave and from the ridge to the walls' foot", () => {
    expect(CUTAWAY_BOX).toEqual({ width: 338, height: 414 });
  });
});

describe("TILE_ROUNDING", () => {
  it("rounds a tile's picture 10 of the cutaway's units on its side of 98", () => {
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
