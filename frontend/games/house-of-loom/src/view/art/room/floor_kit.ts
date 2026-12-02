// The helpers docs/fuzz-dress-up/art/decor-floor.mjs's drawings of the
// things on a room's floor share beyond the kit, ported line for line on
// it, kept apart from the kit so they load with the room rather than with
// the dressing room's chunk.

import type { ColorMode } from "@fz/style/themes";
import type { ArtPalette } from "../art_palette";
import {
  type Art,
  disc,
  oval,
  polar,
  pts,
  shape,
  starPath,
  stroke,
} from "../kit";

/** The ink of the flat shadow a standing piece casts, by the palette's mode, and how much of it shows. */
const SHADOW = {
  ink: { dark: 0x050a14, light: 0x3a4658 },
  opacity: 0.2,
} as const satisfies {
  readonly ink: Readonly<Record<ColorMode, number>>;
  readonly opacity: number;
};

/** Returns the flat shadow a standing piece casts on the floor, about a place across and half a width wide. */
export function shadow(p: ArtPalette, cx: number, half: number): Art {
  return oval(cx, 154, half, 6, SHADOW.ink[p.mode], 0, {
    opacity: SHADOW.opacity,
  });
}

/** Returns a filled shape with its corners rounded off, the rounding some units wide. */
export function soft(d: string, fill: number, round = 5): Art {
  return shape(d, fill, { stroke: { color: fill, width: round } });
}

/** Returns a ball of yarn: a disc with 3 strands wound round it in another color. */
export function yarn(
  cx: number,
  cy: number,
  radius: number,
  fill: number,
  wrap: number,
): Art {
  const r = radius;
  return [
    ...disc(cx, cy, r, fill),
    ...stroke(
      `M${pts(cx - r * 0.78, cy - r * 0.3)} Q${pts(cx - r * 0.1, cy - r * 0.9, cx + r * 0.66, cy - r * 0.5)} M${pts(cx - r * 0.84, cy + r * 0.24)} Q${pts(cx, cy - r * 0.5, cx + r * 0.86, cy + r * 0.08)} M${pts(cx - r * 0.5, cy + r * 0.7)} Q${pts(cx + r * 0.2, cy + r * 0.2, cx + r * 0.7, cy + r * 0.56)}`,
      wrap,
      r * 0.13,
    ),
  ];
}

/** Returns a soccer ball: white felt, 5 night spots round its edge and a night patch in its middle. */
export function soccerBall(
  p: ArtPalette,
  cx: number,
  cy: number,
  radius: number,
): Art {
  let spots = "";
  for (let i = 0; i < 5; i++) {
    const [x, y] = polar(radius * 0.76, i * 72 + 36);
    spots += `M${pts(cx + x, cy + y)} l0.01 0 `;
  }
  return [
    ...disc(cx, cy, radius, p.felt.white),
    ...stroke(spots.trim(), p.felt.night, radius * 0.36),
    ...shape(starPath(cx, cy, radius * 0.42, 0, 5, 0.81), p.felt.night),
  ];
}
