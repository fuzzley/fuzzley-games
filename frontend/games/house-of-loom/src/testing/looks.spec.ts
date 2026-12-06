import { BARE, CLING_SPOTS } from "../rules/look/look";
import { lookOf } from "./looks";

describe("lookOf", () => {
  it("writes a fuzzball arriving with a clinger and a thing on its face as anything-but-pink arrives", () => {
    const look = lookOf({
      cut: "round",
      dye: "pink",
      face: "cheeks",
      clingers: ["bow"],
    });

    expect(look).toStrictEqual({
      cut: "round",
      dye: "pink",
      pattern: "plain",
      charge: 1,
      clingers: [{ id: "bow", at: -62, out: 0.98, turn: -14 }],
      backdrop: "plain",
      face: { id: "cheeks" },
    });
  });

  it("writes a guest arriving in a hat as first-guest arrives", () => {
    const look = lookOf({ cut: "curly", dye: "teal", hat: "nightcap" });

    expect(look).toStrictEqual({
      cut: "curly",
      dye: "teal",
      pattern: "plain",
      charge: 1,
      clingers: [],
      backdrop: "plain",
      hat: { id: "nightcap" },
    });
  });

  it("writes the plain fuzzball for a look that names nothing", () => {
    expect(lookOf({})).toStrictEqual(BARE);
  });

  it("writes each of the fur's parts and its setting as named", () => {
    const look = lookOf({
      cut: "spiky",
      dye: "gold",
      pattern: "stripes",
      second: "teal",
      charge: 3,
      backdrop: "room:bath",
    });

    expect(look).toStrictEqual({
      ...BARE,
      cut: "spiky",
      dye: "gold",
      pattern: "stripes",
      second: "teal",
      charge: 3,
      backdrop: "room:bath",
    });
  });

  it("wears a thing in each slot, by its id or whole where it is dyed", () => {
    const look = lookOf({
      hat: { id: "cap", dye: "gold" },
      glasses: "shades",
      neck: "scarf",
      face: "freckles",
      seat: { id: "cushion", dye: "pink" },
    });

    expect(look).toStrictEqual({
      ...BARE,
      hat: { id: "cap", dye: "gold" },
      glasses: { id: "shades" },
      neck: { id: "scarf" },
      face: { id: "freckles" },
      seat: { id: "cushion", dye: "pink" },
    });
  });

  it("sticks each clinger in the next of the fur's places", () => {
    const look = lookOf({ clingers: ["daisy", { id: "star", dye: "pink" }] });

    expect(look.clingers).toStrictEqual([
      { id: "daisy", ...CLING_SPOTS[0] },
      { id: "star", dye: "pink", ...CLING_SPOTS[1] },
    ]);
  });

  it("throws where it names more clingers than the fur has places", () => {
    const clingers = Array.from(
      { length: CLING_SPOTS.length + 1 },
      () => "bow" as const,
    );

    expect(() => lookOf({ clingers })).toThrow(RangeError);
  });
});
