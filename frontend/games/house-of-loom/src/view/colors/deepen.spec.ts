import { recordOf } from "@fz/core/records";
import { mixColors } from "@fz/phaser/color";
import type { ColorMode } from "@fz/style/themes";
import { DYE_IDS, type DyeId } from "../../rules/catalog/dyes";
import { ART_COLORS, type ArtPalette, FELTS } from "../art/art_palette";
import {
  FUR_STANDS_OUT,
  THING_STANDS_OUT,
  contrast,
  deeperFor,
  luminance,
  plainBehind,
  plateBehind,
  QUIET,
  quiet,
  surfaceBehind,
} from "./deepen";
import { dyeInks } from "./dyes";

/** Returns a palette of a mode with the dyes of its mode and the colors deepening and a room's walls read, every other color a gray none reads. */
function paletteOf(
  mode: ColorMode,
  colors: Pick<ArtPalette, "page" | "panel" | "well" | "text" | "edge">,
): ArtPalette {
  return {
    ...recordOf(ART_COLORS, () => 0x808080),
    felt: recordOf(FELTS, () => 0x808080),
    dyes: dyeInks(mode),
    mode,
    ...colors,
  };
}

/** The design's Classic felt, as art/palette.mjs samples it, whose measures the design's Accessibility gives. */
const FELT = paletteOf("light", {
  page: 0xf3f5f7,
  panel: 0xffffff,
  well: 0xe3e8ef,
  text: 0x17191c,
  edge: 0xcdd5e0,
});

/** The design's Midnight blue, as art/palette.mjs samples it. */
const MIDNIGHT = paletteOf("dark", {
  page: 0x0e1a2b,
  panel: 0x192b47,
  well: 0x16253f,
  text: 0xe4eef8,
  edge: 0x2c426a,
});

/** A dark palette with the Classic felt's surfaces, on which a light palette's would deepen. */
const PALE_DARK: ArtPalette = { ...FELT, mode: "dark" };

/** White, as a white thing and a white fuzzball are dyed in a light palette. */
const WHITE = FELT.dyes.cotton.main;

/** Returns a surface going from a color toward black, a share of the way. */
function towardBlack(color: number): (share: number) => number {
  return (share) => mixColors(0x000000, color, share);
}

/** Returns the dyes whose walls deepen behind a white thing in the Classic felt, each with how deep its main color went. */
function wallsDeepened(): readonly (readonly [DyeId, number])[] {
  return DYE_IDS.flatMap((id) => {
    const dye = FELT.dyes[id];
    const behind = surfaceBehind(dye, "walls", FELT, [WHITE]);
    return behind === dye ? [] : [[id, behind.main] as const];
  });
}

describe("luminance", () => {
  it("reckons white 1 and black 0", () => {
    expect([luminance(0xffffff), luminance(0x000000)]).toEqual([1, 0]);
  });

  it("reckons a mid gray as WCAG does", () => {
    expect(luminance(0x777777)).toBeCloseTo(0.1845, 4);
  });
});

describe("contrast", () => {
  it("reckons black against white 21:1, either way round", () => {
    expect([
      contrast(0x000000, 0xffffff),
      contrast(0xffffff, 0x000000),
    ]).toEqual([21, 21]);
  });

  it("reckons a color against itself 1:1", () => {
    expect(contrast(0x3a4660, 0x3a4660)).toBe(1);
  });

  it.each([
    ["gold", "2.2"],
    ["lime", "2.6"],
    ["orange", "2.7"],
    ["lint", "2.8"],
    ["cotton", "1.2"],
  ] as const)(
    "measures %s fur against the Classic felt's Plain backdrop at %s:1, as the design does",
    (dye, measure) => {
      expect(contrast(FELT.dyes[dye].main, FELT.well).toFixed(1)).toBe(measure);
    },
  );
});

describe("deeperFor", () => {
  it("leaves a surface alone behind a mid-tone, however faint", () => {
    expect(deeperFor(towardBlack(0xeeeeee), [0x999999], FUR_STANDS_OUT)).toBe(
      0,
    );
  });

  it("leaves a surface alone behind a pale thing that already stands out", () => {
    expect(deeperFor(towardBlack(0x777777), [0xffffff], FUR_STANDS_OUT)).toBe(
      0,
    );
  });

  it("leaves a surface alone behind a pale thing no paler than it", () => {
    expect(deeperFor(towardBlack(0xffffff), [0xfbfcfe], FUR_STANDS_OUT)).toBe(
      0,
    );
  });

  it("deepens a surface in steps of 5% until a pale thing on it stands out", () => {
    expect(
      deeperFor(towardBlack(0xeeeeee), [0xffffff], FUR_STANDS_OUT),
    ).toBeCloseTo(0.4);
  });

  it("deepens a surface until every pale thing on it stands out", () => {
    expect(
      deeperFor(towardBlack(0xeeeeee), [0xffffff, 0xf4f4f4], THING_STANDS_OUT),
    ).toBeCloseTo(0.3);
  });

  it("deepens a surface no more than 90% of the way, however faint a pale thing stays", () => {
    expect(deeperFor(towardBlack(0xeeeeee), [0xffffff], 25)).toBeCloseTo(0.9);
  });
});

describe("plainBehind", () => {
  it("deepens the Classic felt's Plain backdrop 45% behind Cotton white fur, to #878b90, as the design does", () => {
    expect(plainBehind(FELT, WHITE)).toBe(0x878b90);
  });

  it("leaves the Plain backdrop alone behind fur that stands out", () => {
    expect(plainBehind(FELT, FELT.dyes.blue.main)).toBe(FELT.well);
  });

  it("leaves the Plain backdrop alone behind mid-tone fur, which a rim answers", () => {
    expect(plainBehind(FELT, FELT.dyes.gold.main)).toBe(FELT.well);
  });

  it("leaves a dark palette's Plain backdrop alone, whatever stands on it", () => {
    expect(plainBehind(PALE_DARK, WHITE)).toBe(PALE_DARK.well);
  });
});

describe("plateBehind", () => {
  it("deepens the Classic felt's plate 25% behind a white thing, until it stands at 2:1, as the design does", () => {
    expect(plateBehind(FELT, WHITE)).toBe(0xb0b4ba);
  });

  it("leaves a plate alone behind a thing that shows on it", () => {
    expect(plateBehind(FELT, FELT.dyes.coral.main)).toBe(FELT.well);
  });

  it("leaves a dark palette's plate alone, whatever stands on it", () => {
    expect(plateBehind(PALE_DARK, WHITE)).toBe(PALE_DARK.well);
  });
});

describe("quiet", () => {
  // Each as the design's art/decor-shell.mjs works it out.
  it.each([
    ["walls", { base: 0x8eaedb, low: 0x789dd0, high: 0xb7cbe8 }],
    ["floor", { base: 0x739dd9, low: 0x638fce, high: 0xa5c0e7 }],
  ] as const)(
    "mixes the %s' dye into a light palette's edge, its seams toward its shade and its pattern toward the panel, as the design's room does",
    (surface, shades) => {
      expect(quiet(FELT.dyes.blue, FELT, QUIET[surface])).toEqual(shades);
    },
  );

  it.each([
    ["walls", "blue", { base: 0x395988, low: 0x2c466c, high: 0x4c6c9b }],
    ["floor", "coral", { base: 0x945359, low: 0x6c424b, high: 0xa56266 }],
    // Its seam's green comes to a half, which rounds as the design's does.
    ["walls", "pink", { base: 0x6a476d, low: 0x4e3a59, high: 0x81597e }],
  ] as const)(
    "mixes the %s' dye into a dark palette's well, its seams toward the page and its pattern toward its tint, as the design's room does",
    (surface, dye, shades) => {
      expect(quiet(MIDNIGHT.dyes[dye], MIDNIGHT, QUIET[surface])).toEqual(
        shades,
      );
    },
  );
});

describe("surfaceBehind", () => {
  it("deepens the Classic felt's walls behind a white thing as the design does: Gold, Lime, Lint gray and Cotton white, the other 8 left alone", () => {
    expect(wallsDeepened()).toEqual([
      ["gold", 0xaa7b06],
      ["lime", 0x708d13],
      ["lint", 0x75808e],
      ["cotton", 0x7e7f82],
    ]);
  });

  it("deepens a wall's shade and tint with its main color, as the design's room does", () => {
    const { main, dark, light } = surfaceBehind(
      FELT.dyes.cotton,
      "walls",
      FELT,
      [WHITE],
    );

    expect({ main, dark, light }).toEqual({
      main: 0x7e7f82,
      dark: 0x636567,
      light: 0x7e8082,
    });
  });

  it("deepens the Classic felt's Cotton white floor behind white fur until it stands at 2:1, as the design does", () => {
    expect(surfaceBehind(FELT.dyes.cotton, "floor", FELT, [WHITE]).main).toBe(
      0x949698,
    );
  });

  it("keeps what else a dye has, such as its rim", () => {
    const gold = { ...FELT.dyes.gold, rim: FELT.dyes.gold.dark };

    expect(surfaceBehind(gold, "walls", FELT, [WHITE]).rim).toBe(gold.rim);
  });

  it("leaves a wall alone with nothing pale before it", () => {
    const cotton = FELT.dyes.cotton;

    expect(surfaceBehind(cotton, "walls", FELT, [FELT.dyes.blue.main])).toBe(
      cotton,
    );
  });

  it("leaves a dark palette's walls alone, whatever stands before them", () => {
    const cotton = PALE_DARK.dyes.cotton;

    expect(surfaceBehind(cotton, "walls", PALE_DARK, [WHITE])).toBe(cotton);
  });
});
