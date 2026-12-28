// What the view's specs draw by: where the sky lies, and how it moves.

import { viewport } from "@fz/phaser/testing/pure";
import { layoutOf } from "../board/layout";
import { type Feel, PINNED_FEEL } from "../feel";

/** A sky of 20 device pixels a width. */
export const LAYOUT = layoutOf(viewport(440, 284, 1));

/** A feel in which no one breathes, so what else moves a fuzzball stands alone. */
export const BREATHLESS: Feel = { ...PINNED_FEEL, breath: 0 };
