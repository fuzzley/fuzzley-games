import { designPart, idsIn } from "../../testing/design_files";
import { SLOT_IDS, WORN_SLOTS, isWornSlot } from "./slots";

/** The fur's shelf and its parts on the sketch's shelves, each the fur's slot. */
const FUR_PARTS = new Set(["fur", "cut", "color", "pattern", "static"]);

/** Returns the slot a shelf or a part of the sketch's is, or none for its scene's shelf, whose seat and backdrop are slots of their own. */
function slotOfShelf(id: string): readonly string[] {
  if (id === "scene") return [];
  if (FUR_PARTS.has(id)) return ["fur"];
  return [id === "clinger" ? "clingers" : id];
}

describe("SLOT_IDS", () => {
  it("lists the sketch's shelves' parts in their order, the fur's 4 as one, the scene's 2 apart and its clinger as the clingers", () => {
    const shelves = idsIn(
      designPart("sketch/room/screen.mjs", "export const TABS", "];"),
    );

    const slots = new Set(shelves.flatMap(slotOfShelf));

    expect(SLOT_IDS).toEqual([...slots]);
  });
});

describe("WORN_SLOTS", () => {
  it("lists the sketch's slots that hold one thing each, in its order", () => {
    const sketch = designPart(
      "sketch/rules.mjs",
      "export const WORN_SLOTS",
      "]);",
    );

    expect(WORN_SLOTS).toEqual(
      [...sketch.matchAll(/"(\w+)"/g)].map(([, slot]) => slot),
    );
  });
});

describe("isWornSlot", () => {
  it.each(WORN_SLOTS)("takes %s", (slot) => {
    expect(isWornSlot(slot)).toBe(true);
  });

  it.each(["clingers", "fur", "backdrop", "Hat", "", 1, null])(
    "refuses %j",
    (value) => {
      expect(isWornSlot(value)).toBe(false);
    },
  );
});
