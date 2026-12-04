// A room's 4 floors, docs/archive/fuzz-dress-up/art/decor-shell.mjs's floor
// DRAWINGS ported line for line on the kit, with its `floor()`: each from
// the floor line to the room's near edge, a quiet pattern in the shades
// `quiet()` mixes from its dye. Every shade is mixed from the dye it is
// handed, so a room that hands it a dye `surfaceBehind()` deepened behind a
// pale thing or pale fur deepens the whole floor, as the design's room
// does.

import { createXorshift } from "@fz/core/random";
import type { RoomThingId } from "../../../rules/catalog/room_things";
import { GROUND, quiet } from "../../colors/deepen";
import type { ThingDrawing } from "../drawing";
import { type Art, box, mix, pts, r1, shape, stitch, stroke } from "../kit";
import { FLOOR_LINE } from "./plan";
import { ROOM_VIEWS } from "./views";

/** Returns a floor from the wall's foot to the room's near edge, with a pattern on it. */
function floor(fill: number, pattern: Art = []): Art {
  return [...box(-200, FLOOR_LINE, 400, 200 - FLOOR_LINE, 0, fill), ...pattern];
}

/** The floors, by their ids, in the order the shelf shows them. */
export const FLOOR_ART = {
  boards: {
    view: ROOM_VIEWS.boards,
    draw: (c, p) => {
      const t = quiet(c, p, GROUND);
      return floor(t.base, [
        ...shape(
          "M-200,90 h130 v22 h-130 Z M40,112 h160 v22 h-160 Z M-40,134 h200 v22 h-200 Z M-200,178 h210 v22 h-210 Z",
          mix(t.base, t.high, 0.6),
        ),
        ...stroke(
          "M-200,112 H200 M-200,134 H200 M-200,156 H200 M-200,178 H200 M-70,90 v22 M130,90 v22 M-150,112 v22 M40,112 v22 M-40,134 v22 M160,134 v22 M-120,156 v22 M80,156 v22 M10,178 v22 M170,178 v22",
          t.low,
          2,
        ),
      ]);
    },
  },
  checkers: {
    view: ROOM_VIEWS.checkers,
    draw: (c, p) => {
      const t = quiet(c, p, GROUND);
      const side = 400 / 14;
      let d = "";
      for (let row = 0; row < 4; row++) {
        for (let col = row % 2; col < 14; col += 2) {
          d += `M${pts(-200 + col * side, 90 + row * 27.5)} h${String(r1(side))} v27.5 h${String(r1(-side))} Z `;
        }
      }
      return floor(
        mix(t.base, t.high, 0.8),
        shape(d.trim(), mix(t.base, t.low, 0.8)),
      );
    },
  },
  carpet: {
    view: ROOM_VIEWS.carpet,
    draw: (c, p) => {
      const t = quiet(c, p, GROUND);
      const rand = createXorshift(23);
      let darker = "";
      let lighter = "";
      for (let i = 0; i < 60; i++) {
        const x = -198 + (i % 15) * 27 + rand() * 18;
        const y = 97 + Math.floor(i / 15) * 27 + rand() * 18;
        const fleck = `M${pts(x, y)} l0.01 0 `;
        if (i % 2 === 0) {
          darker += fleck;
        } else {
          lighter += fleck;
        }
      }
      return floor(t.base, [
        ...stroke(darker.trim(), mix(t.base, t.low, 0.5), 4),
        ...stroke(lighter.trim(), mix(t.base, t.high, 0.8), 4),
      ]);
    },
  },
  mat: {
    view: ROOM_VIEWS.mat,
    draw: (c, p) => {
      const t = quiet(c, p, GROUND);
      const rows = (odd: number): string =>
        [0, 1, 2, 3, 4, 5, 6, 7]
          .filter((row) => row % 2 === odd)
          .map(
            (row) =>
              `M${String(-196 - odd * 24)},${String(r1(96.9 + row * 13.75))} H224`,
          )
          .join(" ");
      return floor(mix(t.base, t.low, 0.5), [
        ...stitch(rows(0), mix(t.base, t.high, 0.6), 9.5, "32 16"),
        ...stitch(rows(1), t.base, 9.5, "32 16"),
      ]);
    },
  },
} as const satisfies Readonly<Partial<Record<RoomThingId, ThingDrawing>>>;
