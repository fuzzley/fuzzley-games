import { BRICK_KIND_IDS, type BrickKindId } from "../../rules/catalog/bricks";
import { TINTS } from "../../rules/levels/level";
import { type BrickColorLook, brickColor, portalInks } from "./brick_colors";
import { type BricksPalette, bricksPalette } from "./palette";

/** Returns `count` distinct sentinel colors starting from `base`. */
function distinctColors(base: number, count: number): readonly number[] {
  return Array.from({ length: count }, (_, i) => base + i);
}

/** A palette whose every brick color slot holds a distinct sentinel so wrong lookups fail. */
const PALETTE: BricksPalette = {
  ...bricksPalette(
    {
      panel: "#ffffff",
      text: "#000000",
      accent: "#00ff00",
      danger: "#ff0000",
      warning: "#ffa500",
    },
    "light",
  ),
  tints: distinctColors(0x100000, TINTS),
  toughTints: distinctColors(0x200000, TINTS),
  ghostTints: {
    hidden: distinctColors(0x300000, TINTS),
    shown: distinctColors(0x400000, TINTS),
  },
  bricks: {
    steel: 0x500001,
    blast: 0x500002,
    gift: 0x500003,
    regrow: 0x500004,
    cage: 0x500005,
    key: 0x500006,
    gate: 0x500007,
    bumper: 0x500008,
  },
  portals: [
    { ring: 0x600001, glyph: 0x600002 },
    { ring: 0x600003, glyph: 0x600004 },
  ],
};

/** Returns a look of a kind in a tint, shown and of the first pair. */
function lookOf(kind: BrickKindId, tint = 0): BrickColorLook {
  return { kind, tint, shown: true, pair: 0 };
}

const SINGLE_STATE_CASES = [
  ["plain", PALETTE.tints[2]],
  ["tough", PALETTE.toughTints[2]],
  ["steel", PALETTE.bricks.steel],
  ["blast", PALETTE.bricks.blast],
  ["gift", PALETTE.bricks.gift],
  ["regrow", PALETTE.bricks.regrow],
  ["cage", PALETTE.bricks.cage],
  ["plated", PALETTE.toughTints[2]],
  ["key", PALETTE.bricks.key],
  ["gate", PALETTE.bricks.gate],
  ["bumper", PALETTE.bricks.bumper],
  ["slider", PALETTE.tints[2]],
] as const;

describe("brickColor", () => {
  it("covers every kind in BRICK_KIND_IDS", () => {
    const tested: readonly BrickKindId[] = [
      ...SINGLE_STATE_CASES.map(([kind]) => kind),
      "ghost",
      "portal",
    ];

    expect([...tested].sort()).toEqual([...BRICK_KIND_IDS].sort());
  });

  it.each(SINGLE_STATE_CASES)(
    "draws a %s brick in its body's color",
    (kind, color) => {
      expect(brickColor(lookOf(kind, 2), PALETTE)).toBe(color);
    },
  );

  it.each([
    [false, PALETTE.ghostTints.hidden[2]],
    [true, PALETTE.ghostTints.shown[2]],
  ] as const)(
    "draws a ghost brick, shown %s, in its tint as it stands",
    (shown, color) => {
      expect(brickColor({ ...lookOf("ghost", 2), shown }, PALETTE)).toBe(color);
    },
  );

  it.each([0, 1])("draws a portal of pair %i in its ring's ink", (pair) => {
    expect(brickColor({ ...lookOf("portal", 2), pair }, PALETTE)).toBe(
      PALETTE.portals[pair]?.ring,
    );
  });

  it("throws for a portal of a pair no level can lay", () => {
    expect(() => brickColor({ ...lookOf("portal"), pair: 2 }, PALETTE)).toThrow(
      "No portal pair 2",
    );
  });

  it("throws for a tint no level can name", () => {
    expect(() => brickColor(lookOf("plain", TINTS), PALETTE)).toThrow(
      "No tint",
    );
  });
});

describe("portalInks", () => {
  it.each([0, 1])("returns the inks of portal pair %i", (pair) => {
    expect(portalInks(PALETTE, pair)).toBe(PALETTE.portals[pair]);
  });

  it("throws for a portal pair the palette doesn't hold", () => {
    expect(() => portalInks(PALETTE, 2)).toThrow("No portal pair 2");
  });
});
