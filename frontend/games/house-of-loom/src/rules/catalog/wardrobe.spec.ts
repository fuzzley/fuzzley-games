import { isListOf, isRecord } from "@fz/core/json";
import {
  designExport,
  designFiles,
  designJson,
  designText,
  idsIn,
} from "../../testing/design_files";
import { STYLE_IDS } from "./styles";
import {
  THING_IDS,
  WARDROBE,
  WARDROBE_IDS,
  isThingId,
  isWardrobeId,
} from "./wardrobe";

/** Returns the things worn the design's art/wardrobe.mjs lists, each as the catalog lists it: its slot in the game's word, and for a hat whether it presses the fur and whether it is fitted. */
async function designThings(): Promise<readonly unknown[]> {
  const items = await designExport("art/wardrobe.mjs", "ITEMS");
  if (!isListOf(items, isRecord)) return [];
  return items.map((item) => ({
    id: item["id"],
    name: item["name"],
    slot: item["slot"] === "clinger" ? "clingers" : item["slot"],
    styles: item["styles"],
    dye: item["dye"],
    ...(item["slot"] === "hat"
      ? {
          presses: item["press"] !== undefined,
          fitted: item["fitted"] === true,
        }
      : {}),
  }));
}

/** Returns the tile a gift of a request's names, as start.json names a tile: a thing by its id, any other by its kind and id. */
function tileOf(gift: unknown): unknown {
  if (!isRecord(gift)) return gift;
  const { kind, id } = gift;
  return kind === "item" ? id : `${String(kind)}:${String(id)}`;
}

/** Returns the tiles the design's requests/ names: each a game starts with, in start.json, then each a request gives, in a set's file. */
function designTiles(): readonly unknown[] {
  const start = designJson("requests/start.json");
  const listed = isRecord(start) ? start["things"] : undefined;
  const things: readonly unknown[] = Array.isArray(listed) ? listed : [];
  const sets = designFiles("requests").filter((file) =>
    file.startsWith("set-"),
  );
  const requests = sets.flatMap((file) => {
    const set = designJson(`requests/${file}`);
    const ofSet = isRecord(set) ? set["requests"] : undefined;
    return isListOf(ofSet, isRecord) ? ofSet : [];
  });
  return [...things, ...requests.map(({ gift }) => tileOf(gift))];
}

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
  it("lists the design's 62 things worn, in its order", () => {
    const things = idsIn(designText("art/wardrobe.mjs"));

    expect(things).toHaveLength(62);
    expect(THING_IDS).toEqual(things);
  });
});

describe("WARDROBE", () => {
  it("lists each thing worn as the design does: its name, slot, styles and dye, and for a hat whether it presses the fur and whether it is fitted", async () => {
    const things = await designThings();

    expect(THING_IDS.map((id) => WARDROBE[id])).toEqual(things);
  });

  it("has the design's 16 hats, 7 pairs of glasses, 9 things for the neck, 7 for the face, 15 clingers and 8 seats", () => {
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
  it("names the design's 89 tiles: 12 cuts, 6 patterns, 9 backdrops and the 62 things worn", () => {
    const kinds = countBy(
      WARDROBE_IDS,
      (id) => /^(\w+):/.exec(id)?.[1] ?? "thing",
    );

    expect(WARDROBE_IDS).toHaveLength(89);
    expect(kinds).toEqual({ cut: 12, pattern: 6, backdrop: 9, thing: 62 });
  });

  it("names each tile a game starts with or a request gives, as the design's files name them, each once", () => {
    const tiles = designTiles();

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
