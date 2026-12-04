import { itemAt } from "@fz/core/records";
import {
  CAKE_SPOTS,
  CAKE_THINGS,
  type CakeDye,
  type CakeThingId,
  type Decoration,
} from "../../testing/made_up/cake";
import { dyeLast, shakeOff, tapSpots } from "./spots";

/** Returns a decoration stuck in one of the made-up cake's places, by the place's number in their order, dyed where a dye is given. */
function stuck(id: CakeThingId, place: number, dye?: CakeDye): Decoration {
  return {
    id,
    ...(dye === undefined ? {} : { dye }),
    ...itemAt(CAKE_SPOTS, place),
  };
}

describe("tapSpots", () => {
  it("sticks a thing in the first place, in its own dye", () => {
    const tapped = tapSpots<Decoration>([], "rose", CAKE_SPOTS);

    expect(tapped).toStrictEqual({
      things: [stuck("rose", 0)],
      moved: [stuck("rose", 0)],
      on: true,
    });
  });

  it("sticks the next thing in the next place, after those in already", () => {
    const tapped = tapSpots([stuck("rose", 0, "mint")], "leaf", CAKE_SPOTS);

    expect(tapped?.things).toStrictEqual([
      stuck("rose", 0, "mint"),
      stuck("leaf", 1),
    ]);
  });

  it("sticks a thing in the first place free, though it went in last", () => {
    const tapped = tapSpots(
      [stuck("rose", 1), stuck("leaf", 2)],
      "pearl",
      CAKE_SPOTS,
    );

    expect(tapped?.things).toStrictEqual([
      stuck("rose", 1),
      stuck("leaf", 2),
      stuck("pearl", 0),
    ]);
  });

  it("takes out a thing tapped again, whatever its dye, leaving the others in their places", () => {
    const tapped = tapSpots(
      [stuck("rose", 0, "mint"), stuck("leaf", 1)],
      "rose",
      CAKE_SPOTS,
    );

    expect(tapped).toStrictEqual({
      things: [stuck("leaf", 1)],
      moved: [stuck("rose", 0, "mint")],
      on: false,
    });
  });

  it("takes out every thing of the kind tapped, saying each in the order they went in", () => {
    const tapped = tapSpots(
      [stuck("rose", 0), stuck("leaf", 1), stuck("rose", 2, "lemon")],
      "rose",
      CAKE_SPOTS,
    );

    expect(tapped).toStrictEqual({
      things: [stuck("leaf", 1)],
      moved: [stuck("rose", 0), stuck("rose", 2, "lemon")],
      on: false,
    });
  });

  it("refuses a thing once every place is filled", () => {
    const tapped = tapSpots(
      [stuck("rose", 0), stuck("leaf", 1), stuck("pearl", 2)],
      "heart",
      CAKE_SPOTS,
    );

    expect(tapped).toBeNull();
  });

  it("takes out a thing tapped again once every place is filled", () => {
    const tapped = tapSpots(
      [stuck("rose", 0), stuck("leaf", 1), stuck("pearl", 2)],
      "leaf",
      CAKE_SPOTS,
    );

    expect(tapped?.things).toStrictEqual([stuck("rose", 0), stuck("pearl", 2)]);
  });

  it("takes the places of a thing that must have a dye only past the type check", () => {
    const painted: readonly (Decoration & { readonly dye: CakeDye })[] = [];

    // @ts-expect-error A thing that must have a dye can't go in in its own.
    const tapped = tapSpots(painted, "rose", CAKE_SPOTS);

    expect(tapped?.moved[0]).not.toHaveProperty("dye");
  });

  it("leaves the things it is handed as they were", () => {
    const things = [stuck("rose", 0), stuck("leaf", 1)];
    const before = structuredClone(things);

    tapSpots(things, "pearl", CAKE_SPOTS);

    expect(things).toStrictEqual(before);
  });
});

describe("dyeLast", () => {
  it("gives the thing that went in last a dye, saying the dye it showed", () => {
    const dyed = dyeLast(
      [stuck("rose", 1), stuck("leaf", 0)],
      "cocoa",
      CAKE_THINGS,
    );

    expect(dyed).toStrictEqual({
      things: [stuck("rose", 1), stuck("leaf", 0, "cocoa")],
      was: "mint",
      is: "cocoa",
    });
  });

  it("leaves the dye out where the thing is dyed back its own", () => {
    const dyed = dyeLast([stuck("leaf", 0, "berry")], "mint", CAKE_THINGS);

    expect(dyed?.things).toStrictEqual([stuck("leaf", 0)]);
  });

  it("does nothing where nothing is in", () => {
    const dyed = dyeLast<Decoration>([], "mint", CAKE_THINGS);

    expect(dyed).toBeNull();
  });

  it("does nothing where the thing that went in last shows that dye already", () => {
    const dyed = dyeLast(
      [stuck("rose", 0), stuck("leaf", 1, "lemon")],
      "lemon",
      CAKE_THINGS,
    );

    expect(dyed).toBeNull();
  });

  it("leaves the things it is handed as they were", () => {
    const things = [stuck("rose", 0), stuck("leaf", 1)];
    const before = structuredClone(things);

    dyeLast(things, "cocoa", CAKE_THINGS);

    expect(things).toStrictEqual(before);
  });
});

describe("shakeOff", () => {
  it("shakes off every thing, saying which", () => {
    const shaken = shakeOff([stuck("rose", 0), stuck("leaf", 1)]);

    expect(shaken).toStrictEqual({
      things: [],
      off: [stuck("rose", 0), stuck("leaf", 1)],
    });
  });

  it("does nothing where nothing is in", () => {
    expect(shakeOff([])).toBeNull();
  });
});
