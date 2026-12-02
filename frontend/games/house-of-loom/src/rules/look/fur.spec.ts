import { lookOf } from "../../testing/looks";
import {
  chargeFur,
  cutFur,
  dyeFur,
  dyeSecond,
  patternFur,
  secondOf,
  springCharge,
  stepCharge,
} from "./fur";

describe("cutFur", () => {
  it("gives the fur a cut", () => {
    expect(cutFur(lookOf({ hat: "crown" }), "mohawk")).toEqual({
      look: lookOf({ cut: "mohawk", hat: "crown" }),
      change: { kind: "cut", was: "round", is: "mohawk" },
    });
  });

  it("changes nothing where the fur has that cut", () => {
    expect(cutFur(lookOf({ cut: "curly" }), "curly")).toBeNull();
  });
});

describe("dyeFur", () => {
  it("gives the fur a dye", () => {
    expect(dyeFur(lookOf({}), "violet")).toEqual({
      look: lookOf({ dye: "violet" }),
      change: { kind: "dye", part: "fur", was: "blue", is: "violet" },
    });
  });

  it("changes nothing where the fur has that dye", () => {
    expect(dyeFur(lookOf({ dye: "lime" }), "lime")).toBeNull();
  });
});

describe("patternFur", () => {
  it("gives the fur a pattern, its second dye as it was", () => {
    const look = lookOf({ pattern: "tips", second: "gold" });

    expect(patternFur(look, "stripes")).toEqual({
      look: lookOf({ pattern: "stripes", second: "gold" }),
      change: { kind: "pattern", was: "tips", is: "stripes" },
    });
  });

  it("changes nothing where the fur has that pattern", () => {
    expect(patternFur(lookOf({}), "plain")).toBeNull();
  });
});

describe("secondOf", () => {
  it("is the second dye the pattern was given", () => {
    expect(secondOf(lookOf({ pattern: "spots", second: "teal" }))).toBe("teal");
  });

  it("is Cotton white where it was given none", () => {
    expect(secondOf(lookOf({ pattern: "spots" }))).toBe("cotton");
  });
});

describe("dyeSecond", () => {
  it("gives the pattern a second dye", () => {
    expect(dyeSecond(lookOf({ pattern: "dipped" }), "coral")).toEqual({
      look: lookOf({ pattern: "dipped", second: "coral" }),
      change: { kind: "dye", part: "second", was: "cotton", is: "coral" },
    });
  });

  it("leaves out a second dye of Cotton white, as one given none", () => {
    const look = lookOf({ pattern: "patch", second: "gold" });

    expect(dyeSecond(look, "cotton")?.look).toEqual(
      lookOf({ pattern: "patch" }),
    );
  });

  it("changes nothing where the pattern shows that dye", () => {
    expect(dyeSecond(lookOf({ pattern: "tips" }), "cotton")).toBeNull();
  });

  it("changes nothing on plain fur", () => {
    expect(dyeSecond(lookOf({ second: "gold" }), "pink")).toBeNull();
  });
});

describe("chargeFur", () => {
  it("puts the fur at a charge, up or down", () => {
    expect(chargeFur(lookOf({ charge: 3 }), 0)).toEqual({
      look: lookOf({ charge: 0 }),
      change: { kind: "charge", was: 3, is: 0 },
    });
  });

  it("changes nothing where the fur is at that charge", () => {
    expect(chargeFur(lookOf({ charge: 2 }), 2)).toBeNull();
  });
});

describe("stepCharge", () => {
  it("steps the charge up a level", () => {
    expect(stepCharge(lookOf({ charge: 1 }))).toEqual({
      look: lookOf({ charge: 2 }),
      change: { kind: "charge", was: 1, is: 2 },
    });
  });

  it("steps Frizzy round to Sleek", () => {
    expect(stepCharge(lookOf({ charge: 3 })).look.charge).toBe(0);
  });
});

describe("springCharge", () => {
  it.each([
    [1, 2.4, 2],
    [1, 2.5, 3],
    [0, 3.8, 3],
  ] as const)(
    "springs fur at %i let go at %f to the nearest level, %i",
    (charge, reached, nearest) => {
      const sprung = springCharge(lookOf({ charge }), reached);

      expect(sprung?.look.charge).toBe(nearest);
    },
  );

  it("changes nothing where the nearest level is the charge it had", () => {
    expect(springCharge(lookOf({ charge: 1 }), 1.4)).toBeNull();
  });
});

describe("the fur's rules", () => {
  it("leave the look they are handed as it was", () => {
    const look = lookOf({ pattern: "tips", second: "gold", charge: 3 });
    const before = structuredClone(look);

    cutFur(look, "star");
    dyeFur(look, "pink");
    patternFur(look, "spots");
    dyeSecond(look, "cotton");
    chargeFur(look, 1);
    stepCharge(look);
    springCharge(look, 0.2);

    expect(look).toEqual(before);
  });
});
