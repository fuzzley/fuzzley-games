import { designPart, idsIn } from "../../testing/design_files";
import { CHARGES, type Charge, isCharge } from "./charges";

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

describe("isCharge", () => {
  it.each([0, 1, 2, 3])("takes %j", (value) => {
    expect(isCharge(value)).toBe(true);
  });

  it.each([-1, 4, 1.5, Number.NaN, "1", null])("refuses %j", (value) => {
    expect(isCharge(value)).toBe(false);
  });
});
