// A lit lamp's light, as docs/fuzz-dress-up/art/room.mjs's roomSvg() casts
// it behind the lamp: 2 flat discs of pale gold about where its light
// falls, the outer as wide as the light and the inner a share as wide,
// each faint, the more so in a dark palette.

import type {
  Answer,
  RoomThing,
  RoomThingId,
} from "../../../rules/catalog/room_things";
import type { Placed } from "../../../rules/house/decor";
import type { ArtPalette } from "../art_palette";
import type { View } from "../drawing";
import { type Art, disc } from "../kit";

/** Returns where the light a thing placed in a room falls while it is lit, as the catalog has it, or none where it is unlit or has no light to cast. */
export function lightCast(
  placed: Placed,
  catalog: Readonly<Record<RoomThingId, Pick<RoomThing, "dye" | "answer">>>,
): Answer["light"] {
  return placed.lit === true ? catalog[placed.id].answer?.light : undefined;
}

/**
 * Returns the light a lit thing casts behind it, in a room's units, where
 * its answer gives it one: its middle and its radius each a share of half
 * the thing's view from the view's middle, the outer disc Gold's tint in a
 * dark palette and its main color in a light one, the inner Gold's tint.
 */
export function lightOf(
  view: View,
  light: Answer["light"],
  palette: ArtPalette,
): Art {
  if (light === undefined) return [];
  const [cx, cy, half] = view;
  const [lx, ly, wide] = light;
  const glow = palette.dyes.gold;
  const dark = palette.mode === "dark";
  return [
    ...disc(
      cx + lx * half,
      cy + ly * half,
      wide * half,
      dark ? glow.light : glow.main,
      { opacity: dark ? 0.2 : 0.24 },
    ),
    ...disc(cx + lx * half, cy + ly * half, wide * half * 0.62, glow.light, {
      opacity: dark ? 0.22 : 0.4,
    }),
  ];
}
