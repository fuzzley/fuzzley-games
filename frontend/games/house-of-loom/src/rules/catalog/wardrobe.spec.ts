import catalogs from "../../testing/fixtures/catalogs.json";
import { STYLE_IDS } from "./styles";
import {
  THING_IDS,
  WARDROBE,
  WARDROBE_IDS,
  isThingId,
  isWardrobeId,
} from "./wardrobe";

/** Returns how many of a list's items fall under each key, in the order each key first comes. */
function countBy<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const key = keyOf(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

describe("THING_IDS", () => {
  it("lists the 62 things worn, in order", () => {
    const things = catalogs.wardrobe.map(({ id }) => id);

    expect(things).toHaveLength(62);
    expect(THING_IDS).toEqual(things);
  });
});

describe("WARDROBE", () => {
  it("lists each thing worn with its pinned name, slot, styles, dye, and hat flags", () => {
    expect(THING_IDS.map((id) => WARDROBE[id])).toEqual(catalogs.wardrobe);
  });

  it("has 16 hats, 7 pairs of glasses, 9 things for the neck, 7 for the face, 15 clingers and 8 seats", () => {
    const slots = countBy(Object.values(WARDROBE), ({ slot }) => slot);

    expect(slots).toEqual({
      hat: 16,
      glasses: 7,
      neck: 9,
      face: 7,
      clingers: 15,
      seat: 8,
    });
  });

  it.each(STYLE_IDS)("has from 10 to 14 things that are %s", (style) => {
    const things = Object.values(WARDROBE).filter(({ styles }) =>
      styles.some((each) => each === style),
    );

    expect(things.length).toBeGreaterThanOrEqual(10);
    expect(things.length).toBeLessThanOrEqual(14);
  });

  it("has 3 hats that leave the fur standing: earmuffs, sprout and antennae", () => {
    const standing = Object.values(WARDROBE).filter(
      (thing) => thing.slot === "hat" && !thing.presses,
    );

    expect(standing.map(({ id }) => id)).toEqual([
      "earmuffs",
      "sprout",
      "antennae",
    ]);
  });
});

describe("WARDROBE_IDS", () => {
  it("names the 89 tiles: 12 cuts, 6 patterns, 9 backdrops and the 62 things worn", () => {
    const kinds = countBy(
      WARDROBE_IDS,
      (id) => /^(\w+):/.exec(id)?.[1] ?? "thing",
    );

    expect(WARDROBE_IDS).toHaveLength(89);
    expect(kinds).toEqual({ cut: 12, pattern: 6, backdrop: 9, thing: 62 });
  });

  it("names each tile a game starts with or a request gives, each once", () => {
    const tiles = [...catalogs.start.things, ...catalogs.requestGifts];

    expect([...tiles].sort()).toEqual([...WARDROBE_IDS].sort());
  });
});

describe("isThingId", () => {
  it.each(THING_IDS)("takes %s", (id) => {
    expect(isThingId(id)).toBe(true);
  });

  it.each(["sofa", "cut:round", "Beanie", "constructor", "", 0, null])(
    "refuses %j",
    (value) => {
      expect(isThingId(value)).toBe(false);
    },
  );
});

describe("isWardrobeId", () => {
  it.each(["cut:mohawk", "pattern:dipped", "backdrop:space", "beanie"])(
    "takes %s",
    (id) => {
      expect(isWardrobeId(id)).toBe(true);
    },
  );

  it.each(["mohawk", "cut:bald", "room:sofa", "backdrop:room:bath", "", null])(
    "refuses %j",
    (value) => {
      expect(isWardrobeId(value)).toBe(false);
    },
  );
});
