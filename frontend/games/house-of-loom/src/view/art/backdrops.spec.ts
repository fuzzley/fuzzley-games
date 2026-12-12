import { keysOf } from "@fz/core/records";
import type { ColorMode } from "@fz/style/themes";
import { BACKDROP_IDS } from "../../rules/catalog/backdrops";
import { DYE_IDS } from "../../rules/catalog/dyes";
import { referencePalette } from "../../testing/reference_palette";
import { canonicalDigest } from "../../testing/digest";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import { portMarks } from "../../testing/svg_marks";
import { BACKDROPS, BACKDROP_ART, backdropBehind } from "./backdrops";
import { WHOLE_VIEW } from "./room/plan";

/** The palettes' modes, dusk's and day's. */
const MODES = ["dark", "light"] as const satisfies readonly ColorMode[];

/** Every backdrop but the Plain one, whose floor and seam the palette's well gives. */
const SCENES = BACKDROP_IDS.filter((id) => id !== "plain");

/** Pinned scene mark digests for non-plain backdrops. */
const SCENE_DIGESTS: Readonly<
  Record<string, { readonly dark: string; readonly light: string }>
> = ART_MARKS.backdrops.scenes;

/** How far apart two colors' channels may lie, in levels, for the two to count as alike. */
const APART_LEVELS = 24;

/** A color as a mark writes one. */
const COLOR = /#[0-9a-f]{6}/g;

/** Returns marks with each color in them written as a hole, so two read alike where they draw the same shapes. */
function shapesOf(marks: readonly string[]): readonly string[] {
  return marks.map((line) => line.replace(COLOR, "#"));
}

/** Returns the most any channel of the colors in some marks lies from the colors in the same places of others, in levels. */
function mostApart(
  marks: readonly string[],
  others: readonly string[],
): number {
  const colors = (lines: readonly string[]): readonly number[] =>
    lines.flatMap((line) =>
      [...line.matchAll(COLOR)].map(([hex]) => parseInt(hex.slice(1), 16)),
    );
  const theirs = colors(others);
  return Math.max(
    ...colors(marks).flatMap((color, i) =>
      [16, 8, 0].map((shift) =>
        Math.abs(
          ((color >> shift) & 0xff) - (((theirs[i] ?? 0) >> shift) & 0xff),
        ),
      ),
    ),
  );
}

describe("BACKDROPS", () => {
  it("draws each backdrop, in the order a shelf shows them", () => {
    expect(keysOf(BACKDROPS)).toEqual(BACKDROP_IDS);
  });

  it.each(SCENES)(
    "draws the %s backdrop at dusk matching its pinned marks",
    (id) => {
      const palette = referencePalette("dark");

      const drawn = BACKDROPS[id](palette);

      expect(canonicalDigest(portMarks(drawn))).toBe(SCENE_DIGESTS[id]?.dark);
    },
  );

  it.each(SCENES)(
    "draws the %s backdrop by day matching its pinned marks",
    (id) => {
      const palette = referencePalette("light");

      const drawn = BACKDROPS[id](palette);

      expect(canonicalDigest(portMarks(drawn))).toBe(SCENE_DIGESTS[id]?.light);
    },
  );

  it.each(MODES)(
    "draws the Plain backdrop's shapes in the %s palette matching its pinned marks",
    (mode) => {
      const palette = referencePalette(mode);

      const drawn = BACKDROPS.plain(palette);

      expect(shapesOf(portMarks(drawn))).toEqual(
        shapesOf(ART_MARKS.backdrops.plain[mode]),
      );
    },
  );

  it.each(MODES)(
    "draws the Plain backdrop's floor and seam within 24 levels of the pinned colors in the %s palette",
    (mode) => {
      const palette = referencePalette(mode);

      const drawn = BACKDROPS.plain(palette);

      expect(
        mostApart(portMarks(drawn), ART_MARKS.backdrops.plain[mode]),
      ).toBeLessThanOrEqual(APART_LEVELS);
    },
  );

  it("draws the Plain backdrop's wall in the palette's well, its floor a step toward the text and its seam a stride", () => {
    const palette = {
      ...referencePalette("dark"),
      well: 0x000000,
      text: 0xffffff,
    };

    const drawn = portMarks(BACKDROPS.plain(palette));

    expect(drawn.map((line) => line.match(COLOR)?.[0])).toEqual([
      "#000000",
      "#0d0d0d",
      "#262626",
    ]);
  });
});

describe("backdropBehind", () => {
  it.each(DYE_IDS.filter((dye) => dye !== "cotton"))(
    "draws the Plain backdrop as it is behind %s fur in the light palette",
    (dye) => {
      const palette = referencePalette("light");

      const drawn = backdropBehind("plain", palette, palette.dyes[dye].main);

      expect(drawn).toEqual(BACKDROPS.plain(palette));
    },
  );

  it("draws the Plain backdrop a tone deeper behind white fur in the light palette, matching its pinned marks", () => {
    const palette = referencePalette("light");
    const white = palette.dyes.cotton.main;

    const drawn = backdropBehind("plain", palette, white);

    expect(canonicalDigest(portMarks(drawn))).toBe(
      ART_MARKS.backdrops.plainBehindWhite,
    );
  });

  it("draws the Plain backdrop as it is behind white fur in the dark palette", () => {
    const palette = referencePalette("dark");

    const drawn = backdropBehind("plain", palette, palette.dyes.cotton.main);

    expect(drawn).toEqual(BACKDROPS.plain(palette));
  });

  it.each(SCENES)(
    "draws the %s backdrop as it is behind white fur in the light palette",
    (id) => {
      const palette = referencePalette("light");

      const drawn = backdropBehind(id, palette, palette.dyes.cotton.main);

      expect(drawn).toEqual(BACKDROPS[id](palette));
    },
  );
});

describe("BACKDROP_ART", () => {
  it("draws each backdrop's tile, by its kind and id, in the order a shelf shows them", () => {
    expect(keysOf(BACKDROP_ART)).toEqual(
      BACKDROP_IDS.map((id) => `backdrop:${id}`),
    );
  });

  it.each(BACKDROP_IDS)(
    "shows the %s backdrop's scene whole on its tile, in any dye",
    (id) => {
      const palette = referencePalette("light");
      const { view, draw } = BACKDROP_ART[`backdrop:${id}`];

      const drawn = draw(palette.dyes.coral, palette);

      expect([view, drawn]).toEqual([WHOLE_VIEW, BACKDROPS[id](palette)]);
    },
  );
});
