// Registry of every brick kind's art, backed by per-kind modules under
// `src/view/art/kinds/` on `@fz/phaser/bricks`' slab (`BRICK_SLAB`).
// Dimensions in the kind modules are in a 200 by 100 coordinate box, drawn at
// the brick's height over 100, except where a constant's comment says
// otherwise. A brick under 30 CSS px wide leaves out its finest details
// (`showsDetail()`).

import type { Brick } from "../../rules/bricks/bricks";
import type { BrickKindId } from "../../rules/catalog/bricks";
import { BLAST_ART } from "./kinds/blast";
import { BUMPER_ART } from "./kinds/bumper";
import { CAGE_ART } from "./kinds/cage";
import { GHOST_ART } from "./kinds/ghost";
import { GIFT_ART } from "./kinds/gift";
import type { BrickArt, BrickLook, CellField } from "./kinds/kit";
import { GATE_ART, KEY_ART } from "./kinds/lock";
import { PLAIN_ART } from "./kinds/plain";
import { PORTAL_ART } from "./kinds/portal";
import {
  REGROW_ART,
  REGROW_RING_STEPS,
  regrowShare,
  regrowingFrame,
} from "./kinds/regrow";
import { SLIDER_ART } from "./kinds/slider";
import { STEEL_ART } from "./kinds/steel";
import { PLATED_ART, TOUGH_ART } from "./kinds/worn";

export {
  type BrickArt,
  type BrickLook,
  type CellField,
  REGROW_RING_STEPS,
  regrowShare,
  regrowingFrame,
};

/** The field a brick is pictured in on its own, as How to play's pictures are: at its first step, no friend yet freed. */
export const PICTURED_FIELD: CellField = { steps: 0, friendsFreed: 0 };

/** How each kind of brick is drawn: its frames, and which one a brick shows. */
export const BRICK_ART = {
  plain: PLAIN_ART,
  tough: TOUGH_ART,
  steel: STEEL_ART,
  blast: BLAST_ART,
  gift: GIFT_ART,
  ghost: GHOST_ART,
  regrow: REGROW_ART,
  cage: CAGE_ART,
  plated: PLATED_ART,
  key: KEY_ART,
  gate: GATE_ART,
  bumper: BUMPER_ART,
  portal: PORTAL_ART,
  slider: SLIDER_ART,
} as const satisfies Readonly<Record<BrickKindId, BrickArt>>;

/**
 * Returns the name of the frame a brick shows, as it and the field beside it
 * stand, or as it is pictured on its own where no field is given; it throws
 * for a brick no level can lay.
 */
export function brickFrame(
  brick: BrickLook,
  field: CellField = PICTURED_FIELD,
): string {
  return BRICK_ART[brick.kind].frameOf(brick, field);
}

/**
 * Returns the frame a cell shows of its brick as the field stands: the
 * brick's own while it stands, a cage's holding the friend the field frees
 * next, its ring while a broken one grows back, and none for one broken for
 * good, an open gate among them.
 */
export function cellFrame(
  brick: Readonly<Brick>,
  field: CellField,
): string | null {
  if (!brick.broken) return brickFrame(brick, field);
  const share = regrowShare(brick, field.steps);
  return share === null ? null : regrowingFrame(share);
}
