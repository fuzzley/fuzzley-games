import { lookOf } from "../../testing/looks";
import { BARE, CLING_SPOTS, type Look } from "./look";
import { readLook } from "./saved_look";

/** A look that names every part: its fur, a thing in each slot, 2 clingers and a room to stand in. */
const WHOLE = lookOf({
  cut: "bunches",
  dye: "teal",
  pattern: "stripes",
  second: "gold",
  charge: 0,
  hat: { id: "witchHat", dye: "lime" },
  glasses: "starSpecs",
  neck: "cape",
  face: "fangs",
  seat: { id: "cauldron", dye: "violet" },
  clingers: ["spider", { id: "moon", dye: "cotton" }],
  backdrop: "room:bath",
});

/** Returns the look that names every part with one part left out. */
function without(part: "second" | "hat" | "glasses" | "neck"): Look {
  const { [part]: _gone, ...rest } = WHOLE;
  return rest;
}

describe("readLook", () => {
  it("reads back a look as it was kept, every part of it", () => {
    const kept: unknown = JSON.parse(JSON.stringify(WHOLE));

    expect(readLook(kept)).toEqual(WHOLE);
  });

  it.each([null, [], "look", 3])("reads no look from %j", (value) => {
    expect(readLook(value)).toBeNull();
  });

  it("reads a record that names nothing as the plain fuzzball", () => {
    expect(readLook({})).toEqual(BARE);
  });

  it.each([
    ["cut", "bald"],
    ["dye", "berry"],
    ["pattern", "checks"],
    ["charge", 4],
    ["backdrop", "moon"],
    ["backdrop", "room:attic"],
    ["backdrop", "home:bath"],
  ] as const)("reads the plain fuzzball's %s for %j", (part, value) => {
    expect(readLook({ ...WHOLE, [part]: value })).toEqual({
      ...WHOLE,
      [part]: BARE[part],
    });
  });

  it("reads a backdrop of the 9", () => {
    expect(readLook({ ...WHOLE, backdrop: "meadow" })?.backdrop).toBe("meadow");
  });

  it("drops a second dye the catalog lacks", () => {
    expect(readLook({ ...WHOLE, second: "berry" })).toEqual(without("second"));
  });

  it("leaves out a second dye of Cotton white, as the fur's rules do", () => {
    expect(readLook({ ...WHOLE, second: "cotton" })).toEqual(without("second"));
  });

  it.each([
    ["the catalog lacks", "hat", { id: "fez" }],
    ["of another slot", "glasses", { id: "scarf" }],
    ["kept as no thing is", "neck", "cape"],
  ] as const)("drops a thing %s", (_, slot, thing) => {
    expect(readLook({ ...WHOLE, [slot]: thing })).toEqual(without(slot));
  });

  it("reads a thing in its own dye where its dye is one the catalog lacks", () => {
    const hat = { id: "witchHat", dye: "berry" };

    expect(readLook({ ...WHOLE, hat })?.hat).toEqual({ id: "witchHat" });
  });

  it("leaves out a thing's dye that is its own", () => {
    const hat = { id: "witchHat", dye: "violet" };

    expect(readLook({ ...WHOLE, hat })?.hat).toEqual({ id: "witchHat" });
  });

  it("drops each clinger it can't trust, keeping the rest in the order they stuck", () => {
    const [first, second, third] = CLING_SPOTS;
    const clingers = [
      { id: "spider", ...first },
      { id: "fez", ...second },
      { id: "crown", ...second },
      { id: "moon", ...third, out: 0.5 },
      { id: "moon", ...third, turn: 0 },
      { id: "star", ...first },
      "leaf",
      { id: "bow", dye: "teal", ...second },
    ];

    expect(readLook({ ...WHOLE, clingers })?.clingers).toEqual([
      { id: "spider", ...first },
      { id: "bow", dye: "teal", ...second },
    ]);
  });

  it("reads clingers that aren't a list as none", () => {
    expect(readLook({ ...WHOLE, clingers: "spider" })?.clingers).toEqual([]);
  });
});
