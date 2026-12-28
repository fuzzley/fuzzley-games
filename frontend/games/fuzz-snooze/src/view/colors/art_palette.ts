import { keysOf, recordOf } from "@fz/core/records";
import { FUZZBALL_INKS, colorNumber, mixColors } from "@fz/phaser/color";
import { kindInks } from "@fz/phaser/fuzzball";
import type { ColorMode, PaletteRole } from "@fz/style/themes";
import { FUZZBALLS, type Fuzzball, HOUSE_KINDS } from "../art/fuzzballs";

/** Describes the palette roles the art is drawn in, as the page sets them, in hex. */
export interface ArtRoles {
  readonly panel: string;
  readonly text: string;
  readonly muted: string;
  readonly warning: string;
}

/** The page's role for each of the colors the art is drawn in, which the shell reads the roles by. */
export const ART_ROLES: Readonly<Record<keyof ArtRoles, PaletteRole>> = {
  panel: "panel",
  text: "text",
  muted: "muted",
  warning: "warning",
};

/** Describes every color the game is drawn in, as the numbers Phaser takes, but its eyes', which the house's marks bring. */
export interface ArtPalette {
  /** The sky, where nothing else is drawn on it: the panel, which stands a shade off the page in every palette. */
  readonly ground: number;
  /** The edge around the sky, which only frames it: the text at a wash over the ground, as the specks' and the rug's colors are, each at its own of {@link WASHES}. */
  readonly edge: number;
  /** The few still specks in the sky, which only decorate it. */
  readonly speck: number;
  /** The rug, which you and the nappers stand out from. */
  readonly rug: number;
  /** The bands and the zigzag across the rug. */
  readonly rugBand: number;
  /** The fringe at the rug's ends. */
  readonly rugFringe: number;
  /** Static, which a spark, a ring and a bolt are drawn in: the warning color. */
  readonly static: number;
  /** A yawn, its puff, and the broken ring where one is popped: the muted text. */
  readonly yawn: number;
  /** Each fuzzball's fur: its kind's ink among the house's, the same in every palette of a mode. */
  readonly fur: Readonly<Record<Fuzzball, number>>;
}

/** How much of the text each still color takes over the sky's ground, a share. */
const WASHES = {
  /** As `--fz-wash-4` lays it. */
  edge: 0.2,
  speck: 0.14,
  rug: 0.08,
  rugBand: 0.26,
  rugFringe: 0.4,
} as const;

/** Returns the colors the game is drawn in in a palette's roles, with the inks of its mode. */
export function artPalette(roles: ArtRoles, mode: ColorMode): ArtPalette {
  const inks = kindInks(FUZZBALL_INKS[mode]);
  const ground = colorNumber(roles.panel);
  const text = colorNumber(roles.text);
  return {
    ground,
    ...recordOf(keysOf(WASHES), (part) =>
      mixColors(text, ground, WASHES[part]),
    ),
    static: colorNumber(roles.warning),
    yawn: colorNumber(roles.muted),
    fur: recordOf(FUZZBALLS, (fuzzball) => inks[HOUSE_KINDS[fuzzball]]),
  };
}
