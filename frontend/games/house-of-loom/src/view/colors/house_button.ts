// The colors House is drawn in, the stage's corner button that opens the
// house card, as docs/archive/house-button-and-welcome/design.md gives them:
// Liana's berry, which no other button wears, its padded edge her berry's
// shade, and its icon white.

import type { ColorMode } from "@fz/style/themes";
import { berryInks } from "./dyes";

/** Describes the colors House is drawn in: its face, the padded edge under it, and its icon. */
export interface HouseButtonInks {
  readonly face: number;
  readonly edge: number;
  readonly icon: number;
}

/** White, as House's icon is drawn in every palette. */
const WHITE = 0xffffff;

/** Returns the colors House is drawn in, in a mode. */
export function houseButtonInks(mode: ColorMode): HouseButtonInks {
  const { main, dark } = berryInks(mode);
  return { face: main, edge: dark, icon: WHITE };
}
