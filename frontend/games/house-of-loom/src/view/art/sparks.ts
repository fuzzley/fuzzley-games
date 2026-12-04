// The sparks of static about a fuzzball whose fur is on end,
// docs/archive/fuzz-dress-up/art/doll.mjs's sparks() ported line for line on
// the kit: 5 zigzags in a ring about the fuzzball, fading in as the fur passes
// Fluffy and flickering as the ring turns.

import type { ArtPalette } from "./art_palette";
import { type Art, polar, pts, r1, stroke } from "./kit";

/** Where each spark lies about the fuzzball, in degrees clockwise from straight up. */
const SPARKS = [-58, 20, 96, 168, 236] as const satisfies readonly number[];

/** The charge past which sparks crackle about the fur, and how much further it rises before they show in full, at Frizzy, as the design's dollSvg() fades them in. */
const SPARKING = { from: 2.4, rise: 0.6 } as const;

/** Returns how strong the sparks about fur at a charge are, from 0, none, below the charge they start at, to 1 at Frizzy. */
export function sparkStrength(charge: number): number {
  return charge > SPARKING.from
    ? Math.min(1, (charge - SPARKING.from) / SPARKING.rise)
    : 0;
}

/** Where each spark lies about the fuzzball unturned, in its units: the point sparks() lays it about, which its turn moves round the fuzzball's middle. */
export const SPARK_PLACES = SPARKS.map((a, i) => polar(150 + (i % 2) * 12, a));

/** Returns the sparks about a fuzzball, at a strength from 0, none, to 1, turned some degrees to flicker. */
export function sparks(
  inks: Pick<ArtPalette, "spark">,
  strength = 1,
  turn = 0,
): Art {
  if (strength <= 0) return [];
  return SPARKS.flatMap((a, i) => {
    const [x, y] = polar(150 + (i % 2) * 12, a + turn);
    const s = 9 + (i % 3) * 2.5;
    return stroke(
      `M${pts(x - s, y - s)} L${pts(x + s * 0.2, y - s * 0.1)} L${pts(x - s * 0.3, y + s * 0.2)} L${pts(x + s, y + s)}`,
      inks.spark,
      5,
      { opacity: r1(strength) },
    );
  });
}
