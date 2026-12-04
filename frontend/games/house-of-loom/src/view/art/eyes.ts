// The fuzzball's eyes, docs/archive/fuzz-dress-up/art/doll.mjs's eyes() ported
// line for line on the kit: two dark ovals, each with a glint, made into
// the 7 faces a fuzzball pulls, and moved to look where it looks. They
// are the design's own, not the house's fuzzball's (C4), so the glasses
// and the lashes the design draws over them sit where it drew them.

import type { ArtPalette } from "./art_palette";
import type { Face } from "./faces";
import { type Art, disc, oval, pts, shape, stroke } from "./kit";

/** Where each eye's middle lies, how far from the fuzzball's middle and how high, and how big it is at rest. */
export const EYES = { apart: 22, y: -6, rx: 13, ry: 17 } as const;

/** How many times its size at rest a wide eye is drawn. */
export const WIDE_EYE = 1.16;

/** Says how far the eyes are moved to look somewhere, in the doll's units across and down, straight ahead where it gives neither. */
export interface EyeShift {
  readonly dx?: number;
  readonly dy?: number;
}

/** The colors the eyes are drawn in: the eyes' own, and their glint. */
export type EyeInks = Pick<ArtPalette, "eye" | "glint">;

/** A way one eye is drawn: each face's but a wink's, which is one eye at rest and one happy. */
export type EyeKind = Exclude<Face, "wink">;

/** Returns how the eye on a side, -1 for the left and 1 for the right, is drawn for a face. */
export function eyeKindOf(face: Face, side: -1 | 1): EyeKind {
  if (face !== "wink") return face;
  return side < 0 ? "rest" : "happy";
}

/** Returns one eye drawn a way, its middle at a place and its glint moved by the eyes' shift. */
function eye(
  kind: EyeKind,
  side: -1 | 1,
  [cx, cy]: readonly [number, number],
  { dx, dy }: Required<EyeShift>,
  inks: EyeInks,
): Art {
  const ink = inks.eye;
  switch (kind) {
    case "blink":
      return stroke(
        `M${pts(cx - 11, cy + 3)} L${pts(cx + 11, cy + 3)}`,
        ink,
        5.6,
      );
    case "happy":
      return stroke(
        `M${pts(cx - 12, cy + 5)} Q${pts(cx, cy - 16, cx + 12, cy + 5)}`,
        ink,
        6.4,
      );
    case "cross":
      return stroke(
        `M${pts(cx - side * 10, cy - 11)} L${pts(cx + side * 7, cy)} L${pts(cx - side * 10, cy + 11)}`,
        ink,
        6,
      );
    case "sleepy":
      return [
        ...shape(
          `M${pts(cx - EYES.rx, cy + 1)} A${pts(EYES.rx, EYES.ry * 0.8)} 0 0 0 ${pts(cx + EYES.rx, cy + 1)} Z`,
          ink,
        ),
        ...stroke(
          `M${pts(cx - EYES.rx - 1, cy + 1)} L${pts(cx + EYES.rx + 1, cy + 1)}`,
          ink,
          4.4,
        ),
      ];
    case "rest":
    case "wide": {
      const grow = kind === "wide" ? WIDE_EYE : 1;
      return [
        ...oval(cx, cy, EYES.rx * grow, EYES.ry * grow, ink),
        ...disc(
          cx + 3.8 + dx * 0.12,
          cy - 7 + dy * 0.12,
          4.4 * grow,
          inks.glint,
        ),
      ];
    }
  }
}

/** Returns the fuzzball's eyes making a face, moved to look somewhere. */
export function eyes(face: Face, inks: EyeInks, gaze: EyeShift = {}): Art {
  const dx = gaze.dx ?? 0;
  const dy = gaze.dy ?? 0;
  return ([-1, 1] as const).flatMap((side) =>
    eye(
      eyeKindOf(face, side),
      side,
      [side * EYES.apart + dx, EYES.y + dy],
      { dx, dy },
      inks,
    ),
  );
}
