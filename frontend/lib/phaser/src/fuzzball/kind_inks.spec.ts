import { FUZZBALL_INKS } from "../color";
import { kindInks } from "./kind_inks";
import type { FuzzballKind } from "./kinds";

describe("kindInks", () => {
  it.each([
    ["blue", 0x2c72d6, 0x72adff],
    ["red", 0xd33f37, 0xff7b70],
    ["amber", 0x957000, 0xf2cb45],
    ["green", 0x2c8a3a, 0x72d36a],
    ["violet", 0x8b55dc, 0xb892ff],
    ["pink", 0xc83a8e, 0xff7dc3],
  ] satisfies readonly (readonly [FuzzballKind, number, number])[])(
    "inks the %s kind by its place among each mode's fuzzball inks",
    (kind, light, dark) => {
      const modes = [
        kindInks(FUZZBALL_INKS.light),
        kindInks(FUZZBALL_INKS.dark),
      ];

      expect(modes.map((inks) => inks[kind])).toEqual([light, dark]);
    },
  );

  it("throws where the inks are too few to hold a kind's place", () => {
    expect(() => kindInks([0x111111, 0x222222, 0x333333])).toThrow(RangeError);
  });
});
