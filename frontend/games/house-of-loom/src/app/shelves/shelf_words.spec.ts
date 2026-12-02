import type { Part } from "../../rules/game/game";
import type { Look } from "../../rules/look/look";
import { lookOf } from "../../testing/looks";
import { NOTHING_ON, type ShelfWords, shelfWords } from "./shelf_words";

/** What a shelf says where it says nothing but a line. */
const SAID: ShelfWords = { title: null, line: null, dye: null, shake: false };

describe("shelfWords", () => {
  it.each<[Part, Look, string]>([
    ["cut", lookOf({ cut: "curly" }), "8 big curls."],
    ["dye", lookOf({ dye: "gold" }), "Gold fur."],
    ["dye", lookOf({ dye: "lint" }), "Lint gray fur."],
    ["pattern", lookOf({}), "One color all over."],
    [
      "charge",
      lookOf({ charge: 3 }),
      "Fur standing on end, with sparks. Hold the fuzzball to charge its fur.",
    ],
    [
      "backdrop",
      lookOf({ backdrop: "room:loomRoom" }),
      "The loom room, as it is now.",
    ],
  ])("says the %s shelf's line", (part, look, line) => {
    expect(shelfWords(part, look)).toEqual({ ...SAID, line });
  });

  it.each<[Part, Look]>([
    ["backdrop", lookOf({ backdrop: "meadow" })],
    ["seat", lookOf({})],
  ])(
    "says nothing over the %s shelf, its tile ringed or Nothing pressed",
    (part, look) => {
      expect(shelfWords(part, look)).toEqual(SAID);
    },
  );

  it("shows the pattern's second dye in place of its line, Cotton white where it was given none", () => {
    expect(shelfWords("pattern", lookOf({ pattern: "tips" }))).toEqual({
      ...SAID,
      dye: { id: "cotton", name: "Cotton white", label: "Pattern color" },
    });
  });

  it("shows the pattern's second dye given", () => {
    expect(
      shelfWords("pattern", lookOf({ pattern: "spots", second: "gold" })).dye
        ?.id,
    ).toBe("gold");
  });

  it("titles a worn slot's shelf with its thing and styles, its dye shown", () => {
    expect(shelfWords("hat", lookOf({ hat: "beanie" }))).toEqual({
      ...SAID,
      title: { name: "Beanie", styles: "Cozy, Sporty" },
      dye: { id: "coral", name: "Coral", label: "Beanie color" },
    });
  });

  it("titles the face's shelf with what the face has on", () => {
    expect(shelfWords("face", lookOf({ face: "freckles" })).title?.name).toBe(
      "Freckles",
    );
  });

  it("shows the dye a thing was given", () => {
    expect(
      shelfWords("neck", lookOf({ neck: { id: "scarf", dye: "teal" } })).dye
        ?.id,
    ).toBe("teal");
  });

  it("titles a bare slot's shelf Nothing on, with no dye to show", () => {
    expect(shelfWords("glasses", lookOf({}))).toEqual({
      ...SAID,
      title: { name: NOTHING_ON, styles: "" },
    });
  });

  it("shows a seat's dye, its tab having no row for its name", () => {
    expect(shelfWords("seat", lookOf({ seat: "cushion" }))).toEqual({
      ...SAID,
      dye: { id: "coral", name: "Coral", label: "Cushion color" },
    });
  });

  it("counts the clingers in the fur, and shows the last one's dye and Shake off", () => {
    expect(
      shelfWords(
        "clingers",
        lookOf({ clingers: ["daisy", { id: "star", dye: "pink" }] }),
      ),
    ).toEqual({
      ...SAID,
      title: { name: "2 of 8 in the fur", styles: "" },
      dye: { id: "pink", name: "Pink", label: "Star color" },
      shake: true,
    });
  });

  it("counts no clinger in the fur, with neither a dye nor Shake off", () => {
    expect(shelfWords("clingers", lookOf({}))).toEqual({
      ...SAID,
      title: { name: "0 of 8 in the fur", styles: "" },
    });
  });
});
