import { DYE_IDS } from "../../rules/catalog/dyes";
import { contrast } from "./deepen";
import { dyeInks } from "./dyes";
import { rimmed } from "./rim";

/** The Plain backdrop of the design's Classic felt, as art/palette.mjs samples its well. */
const FELT_PLAIN = 0xe3e8ef;

/** The Plain backdrop of the design's Midnight blue. */
const MIDNIGHT_PLAIN = 0x16253f;

describe("rimmed", () => {
  it("rims Gold, Orange, Lime and Lint gray fur on the Classic felt's Plain backdrop, as the design does", () => {
    const dyes = rimmed(dyeInks("light"), FELT_PLAIN);

    expect(DYE_IDS.filter((id) => dyes[id].rim !== undefined)).toEqual([
      "gold",
      "orange",
      "lime",
      "lint",
    ]);
  });

  it("rims fur in its dye's dark shade", () => {
    const gold = rimmed(dyeInks("light"), FELT_PLAIN).gold;

    expect(gold.rim).toBe(gold.dark);
  });

  it.each([
    ["gold", "3.5"],
    ["lime", "4.1"],
    ["orange", "4.2"],
    ["lint", "4.3"],
  ] as const)(
    "rims %s fur that stands at %s:1 against the Classic felt's Plain backdrop, as the design measures",
    (dye, measure) => {
      const { rim = 0 } = rimmed(dyeInks("light"), FELT_PLAIN)[dye];

      expect(contrast(rim, FELT_PLAIN).toFixed(1)).toBe(measure);
    },
  );

  it("leaves pale Cotton white fur unrimmed, however faint, as a deeper backdrop answers it", () => {
    const dyes = rimmed(dyeInks("light"), FELT_PLAIN);

    expect(dyes.cotton).toEqual(dyeInks("light").cotton);
  });

  it("rims no fur on the Midnight blue's Plain backdrop, as the design does", () => {
    const dyes = rimmed(dyeInks("dark"), MIDNIGHT_PLAIN);

    expect(dyes).toEqual(dyeInks("dark"));
  });

  it("rims the fur of a dye that stands out on one backdrop and not on another", () => {
    const blue = dyeInks("dark").blue;

    expect([
      rimmed(dyeInks("dark"), MIDNIGHT_PLAIN).blue.rim,
      rimmed(dyeInks("dark"), 0xffffff).blue.rim,
    ]).toEqual([undefined, blue.dark]);
  });
});
