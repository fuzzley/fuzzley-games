import { cssHex } from "@fz/phaser/color";
import type { ColorMode } from "@fz/style/themes";
import { DYE_IDS, type DyeId } from "../../rules/catalog/dyes";
import type { DyeInks } from "../art/art_palette";
import { BERRY, DYE_MAINS, berryInks, dyeInks } from "./dyes";

/** Pinned [main, dark, light] hex triples for every dye in each mode, in shelf order. */
const PINNED_DYES = {
  dark: [
    ["blue", ["#72aeff", "#5888c8", "#add0ff"]],
    ["coral", ["#ff7b70", "#c0625e", "#ffb2ac"]],
    ["gold", ["#f2cb44", "#b79d3e", "#f7e193"]],
    ["green", ["#72d36b", "#58a35a", "#ade5a9"]],
    ["violet", ["#b892ff", "#8c73c8", "#d6c0ff"]],
    ["pink", ["#f47fb9", "#b86594", "#f9b5d6"]],
    ["teal", ["#45cfc0", "#37a099", "#93e3da"]],
    ["orange", ["#ff9d4d", "#c07b44", "#ffc698"]],
    ["lime", ["#c3e45a", "#94af4e", "#dcef9f"]],
    ["cocoa", ["#c08d68", "#926f58", "#dabda7"]],
    ["lint", ["#aab6c6", "#818d9e", "#ced5de"]],
    ["cotton", ["#f1f5fb", "#b6bcc5", "#f7f9fd"]],
  ],
  light: [
    ["blue", ["#266ed3", "#2258a3", "#81abe5"]],
    ["coral", ["#e0483f", "#ac3c36", "#ed9590"]],
    ["gold", ["#cf9300", "#9f7307", "#e3c06b"]],
    ["green", ["#288040", "#246537", "#82b590"]],
    ["violet", ["#8b55d2", "#6d45a3", "#bc9ce5"]],
    ["pink", ["#cc3187", "#9d2b6b", "#e188b9"]],
    ["teal", ["#0f8f86", "#11706a", "#74beb9"]],
    ["orange", ["#e06a10", "#ac5513", "#eda974"]],
    ["lime", ["#7a9a12", "#607815", "#b2c476"]],
    ["cocoa", ["#8a5a3c", "#6c4934", "#bb9f8e"]],
    ["lint", ["#7f8b9b", "#646d7a", "#b5bcc5"]],
    ["cotton", ["#fbfcfe", "#c0c1c3", "#fdfdfe"]],
  ],
} as const satisfies Readonly<
  Record<
    ColorMode,
    readonly (readonly [DyeId, readonly [string, string, string]])[]
  >
>;

/** Returns a dye's main color, its shade and its tint as lowercase hex strings. */
function written({ main, dark, light }: DyeInks): readonly string[] {
  return [main, dark, light].map(cssHex);
}

describe("DYE_MAINS", () => {
  it.each(["dark", "light"] as const)(
    "lists each dye's main color in a %s palette in shelf order",
    (mode) => {
      const mains = Object.entries(DYE_MAINS[mode]).map(
        ([dye, main]) => [dye, cssHex(main)] as const,
      );

      expect(mains).toEqual(
        PINNED_DYES[mode].map(([dye, [main]]) => [dye, main] as const),
      );
    },
  );
});

describe("BERRY", () => {
  it("sets Liana's berry in each mode", () => {
    expect([cssHex(BERRY.dark), cssHex(BERRY.light)]).toEqual([
      "#ea2066",
      "#c51648",
    ]);
  });
});

describe("dyeInks", () => {
  it.each([
    ["dark", "blue", ["#72aeff", "#5888c8", "#add0ff"]],
    ["dark", "cotton", ["#f1f5fb", "#b6bcc5", "#f7f9fd"]],
    ["light", "gold", ["#cf9300", "#9f7307", "#e3c06b"]],
    ["light", "teal", ["#0f8f86", "#11706a", "#74beb9"]],
  ] as const)("shades and tints a %s palette's %s", (mode, dye, colors) => {
    expect(written(dyeInks(mode)[dye])).toEqual(colors);
  });

  it.each(["dark", "light"] as const)(
    "shades and tints every dye of a %s palette",
    (mode) => {
      const inks = dyeInks(mode);

      const drawn = DYE_IDS.map((dye) => [dye, written(inks[dye])] as const);

      expect(drawn).toEqual(PINNED_DYES[mode]);
    },
  );

  it.each(["dark", "light"] as const)(
    "gives every dye of a %s palette its main color",
    (mode) => {
      const inks = dyeInks(mode);

      expect(DYE_IDS.map((dye) => inks[dye].main)).toEqual(
        Object.values(DYE_MAINS[mode]),
      );
    },
  );

  it.each(["dark", "light"] as const)(
    "gives no dye of a %s palette a rim, which is the palette's to give",
    (mode) => {
      const inks = dyeInks(mode);

      expect(DYE_IDS.filter((dye) => "rim" in inks[dye])).toEqual([]);
    },
  );
});

describe("berryInks", () => {
  it.each([
    ["dark", ["#ea2066", "#b11e57", "#f37ea6"]],
    ["light", ["#c51648", "#98173d", "#dd7895"]],
  ] as const)(
    "shades and tints Liana's berry in a %s palette as a dye is",
    (mode, colors) => {
      expect(written(berryInks(mode))).toEqual(colors);
    },
  );
});
