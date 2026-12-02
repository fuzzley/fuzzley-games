import { designModule, designPart, idsIn } from "../../testing/design_files";
import {
  CHARGES,
  CHARGE_LEVELS,
  CHARGE_WORDS,
  type Charge,
  isCharge,
} from "./charges";

describe("CHARGES", () => {
  it("lists the design's 4 charges, from Sleek to Frizzy", () => {
    expect(CHARGES).toEqual(
      idsIn(designPart("art/doll.mjs", "export const CHARGES", "];")),
    );
  });

  it("has a place for each charge a look takes, and no other", () => {
    expectTypeOf<`${Charge}`>().toEqualTypeOf<
      Exclude<keyof typeof CHARGES, keyof (readonly unknown[])>
    >();
  });
});

describe("CHARGE_LEVELS", () => {
  it("lists each charge's place among the charges, from Sleek to Frizzy", () => {
    expect(CHARGE_LEVELS).toEqual(CHARGES.map((_, place) => place));
  });
});

describe("CHARGE_WORDS", () => {
  it("lists each charge as the design does, with its name and its line, from Sleek to Frizzy", async () => {
    const { CHARGES: design } = await designModule("art/doll.mjs");

    expect(CHARGES.map((name) => CHARGE_WORDS[name])).toEqual(design);
  });
});

describe("isCharge", () => {
  it.each([0, 1, 2, 3])("takes %j", (value) => {
    expect(isCharge(value)).toBe(true);
  });

  it.each([-1, 4, 1.5, Number.NaN, "1", null])("refuses %j", (value) => {
    expect(isCharge(value)).toBe(false);
  });
});
