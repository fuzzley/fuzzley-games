import { itemAt } from "@fz/core/records";
import type { DyeId } from "../catalog/dyes";
import type { ThingId } from "../catalog/wardrobe";
import { CLING_SPOTS, type ClingSpot, type Clung } from "../look/look";
import { dyeLast, shakeOff, tapSpots } from "./spots";

/** The first 3 places in the fur, for small-capacity tests. */
const THREE_SPOTS: readonly ClingSpot[] = CLING_SPOTS.slice(0, 3);

/** Returns a clinger stuck in one of the first 3 places, by its number in their order, dyed where a dye is given. */
function stuck(id: ThingId, place: number, dye?: DyeId): Clung {
  return {
    id,
    ...(dye === undefined ? {} : { dye }),
    ...itemAt(THREE_SPOTS, place),
  };
}

describe("tapSpots", () => {
  it("sticks a clinger in the first place, in its own dye", () => {
    const tapped = tapSpots([], "daisy", THREE_SPOTS);

    expect(tapped).toStrictEqual({
      clingers: [stuck("daisy", 0)],
      moved: [stuck("daisy", 0)],
      on: true,
    });
  });

  it("sticks the next clinger in the next place, after those in already", () => {
    const tapped = tapSpots([stuck("daisy", 0, "teal")], "leaf", THREE_SPOTS);

    expect(tapped?.clingers).toStrictEqual([
      stuck("daisy", 0, "teal"),
      stuck("leaf", 1),
    ]);
  });

  it("sticks a clinger in the first place free, though it went in last", () => {
    const tapped = tapSpots(
      [stuck("daisy", 1), stuck("leaf", 2)],
      "star",
      THREE_SPOTS,
    );

    expect(tapped?.clingers).toStrictEqual([
      stuck("daisy", 1),
      stuck("leaf", 2),
      stuck("star", 0),
    ]);
  });

  const first = itemAt(THREE_SPOTS, 0);

  it.each([
    { field: "at", other: { ...first, at: first.at + 1 } },
    { field: "out", other: { ...first, out: first.out + 0.01 } },
    { field: "turn", other: { ...first, turn: first.turn + 1 } },
  ] as const)(
    "treats a place that differs only in $field as free",
    ({ other }) => {
      const tapped = tapSpots([{ id: "daisy", ...other }], "leaf", [first]);

      expect(tapped?.moved).toStrictEqual([{ id: "leaf", ...first }]);
    },
  );

  it("takes out a clinger tapped again, whatever its dye, leaving the others in their places", () => {
    const tapped = tapSpots(
      [stuck("daisy", 0, "teal"), stuck("leaf", 1)],
      "daisy",
      THREE_SPOTS,
    );

    expect(tapped).toStrictEqual({
      clingers: [stuck("leaf", 1)],
      moved: [stuck("daisy", 0, "teal")],
      on: false,
    });
  });

  it("takes out every clinger of the kind tapped, saying each in the order they went in", () => {
    const tapped = tapSpots(
      [stuck("daisy", 0), stuck("leaf", 1), stuck("daisy", 2, "gold")],
      "daisy",
      THREE_SPOTS,
    );

    expect(tapped).toStrictEqual({
      clingers: [stuck("leaf", 1)],
      moved: [stuck("daisy", 0), stuck("daisy", 2, "gold")],
      on: false,
    });
  });

  it("refuses a clinger once every place is filled", () => {
    const tapped = tapSpots(
      [stuck("daisy", 0), stuck("leaf", 1), stuck("star", 2)],
      "heart",
      THREE_SPOTS,
    );

    expect(tapped).toBeNull();
  });

  it("takes out a clinger tapped again once every place is filled", () => {
    const tapped = tapSpots(
      [stuck("daisy", 0), stuck("leaf", 1), stuck("star", 2)],
      "leaf",
      THREE_SPOTS,
    );

    expect(tapped?.clingers).toStrictEqual([
      stuck("daisy", 0),
      stuck("star", 2),
    ]);
  });

  it("leaves the clingers it is handed as they were", () => {
    const clingers = [stuck("daisy", 0), stuck("leaf", 1)];
    const before = structuredClone(clingers);

    tapSpots(clingers, "star", THREE_SPOTS);

    expect(clingers).toStrictEqual(before);
  });
});

describe("dyeLast", () => {
  it("gives the clinger that went in last a dye, saying the dye it showed", () => {
    const dyed = dyeLast([stuck("daisy", 1), stuck("leaf", 0)], "cocoa");

    expect(dyed).toStrictEqual({
      clingers: [stuck("daisy", 1), stuck("leaf", 0, "cocoa")],
      was: "green",
      is: "cocoa",
    });
  });

  it("leaves the dye out where the clinger is dyed back its own", () => {
    const dyed = dyeLast([stuck("leaf", 0, "coral")], "green");

    expect(dyed?.clingers).toStrictEqual([stuck("leaf", 0)]);
  });

  it("does nothing where nothing is in", () => {
    expect(dyeLast([], "teal")).toBeNull();
  });

  it("does nothing where the clinger that went in last shows that dye already", () => {
    const dyed = dyeLast([stuck("daisy", 0), stuck("leaf", 1, "gold")], "gold");

    expect(dyed).toBeNull();
  });

  it("leaves the clingers it is handed as they were", () => {
    const clingers = [stuck("daisy", 0), stuck("leaf", 1)];
    const before = structuredClone(clingers);

    dyeLast(clingers, "cocoa");

    expect(clingers).toStrictEqual(before);
  });
});

describe("shakeOff", () => {
  it("shakes off every clinger, saying which", () => {
    const shaken = shakeOff([stuck("daisy", 0), stuck("leaf", 1)]);

    expect(shaken).toStrictEqual({
      clingers: [],
      off: [stuck("daisy", 0), stuck("leaf", 1)],
    });
  });

  it("does nothing where nothing is in", () => {
    expect(shakeOff([])).toBeNull();
  });
});
