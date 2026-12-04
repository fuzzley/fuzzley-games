// A room's 7 walls, docs/archive/fuzz-dress-up/art/decor-shell.mjs's first 7
// DRAWINGS ported line for line on the kit, with its `wall()`: each a quiet
// pattern from the ceiling to the floor, in the shades `quiet()` mixes from
// its dye, and a baseboard along its foot. Every shade is mixed from the dye
// it is handed, so a room that hands it a dye `surfaceBehind()` deepened
// behind a pale thing or pale fur deepens the whole wall, as the design's
// room does.

import { createXorshift } from "@fz/core/random";
import type { RoomThingId } from "../../../rules/catalog/room_things";
import { type Shades, WALL, quiet } from "../../colors/deepen";
import type { ThingDrawing } from "../drawing";
import {
  type Art,
  box,
  mix,
  pts,
  shape,
  starPath,
  stitch,
  stroke,
} from "../kit";
import { FLOOR_LINE } from "./plan";
import { ROOM_VIEWS } from "./views";

/** Returns a wall from the ceiling to the floor, a pattern on it and a baseboard along its foot. */
function wall(t: Shades, pattern: Art = []): Art {
  return [
    ...box(-200, -200, 400, FLOOR_LINE + 202, 0, t.base),
    ...pattern,
    ...box(-200, FLOOR_LINE - 15, 400, 17, 0, t.high),
    ...stitch(
      `M-194,${String(FLOOR_LINE - 8)} L194,${String(FLOOR_LINE - 8)}`,
      t.low,
      2,
      "6 7",
    ),
  ];
}

/** The walls, by their ids, in the order the shelf shows them. */
export const WALLS_ART = {
  paint: {
    view: ROOM_VIEWS.paint,
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      return wall(t, stitch("M-194,-176 L194,-176", t.low, 2, "6 7"));
    },
  },
  stripes: {
    view: ROOM_VIEWS.stripes,
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      let d = "";
      for (let x = -190; x < 200; x += 40) {
        d += `M${String(x)},-200 h20 v280 h-20 Z `;
      }
      return wall(t, shape(d.trim(), t.high));
    },
  },
  dots: {
    view: ROOM_VIEWS.dots,
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      let d = "";
      for (let row = 0; row < 7; row++) {
        for (let x = row % 2 === 1 ? -198 : -176; x < 200; x += 44) {
          d += `M${String(x)},${String(-180 + row * 38)} l0.01 0 `;
        }
      }
      return wall(t, stroke(d.trim(), t.high, 13));
    },
  },
  panels: {
    view: ROOM_VIEWS.panels,
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      const boards: Art[] = [];
      for (let x = -194; x < 200; x += 80) {
        boards.push(
          box(x, -188, 68, 170, 9, t.high),
          box(x, 2, 68, 62, 9, t.high),
        );
      }
      return wall(t, [
        ...boards.flat(),
        ...stitch("M-194,-8 L194,-8", t.low, 2, "6 7"),
      ]);
    },
  },
  woven: {
    view: ROOM_VIEWS.woven,
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      // A strand is one dashed line, a dash and a gap to every 2 cells, and
      // every other strand starts a cell later, so 4 paths draw the weave.
      const strands = (odd: number): readonly [rows: string, cols: string] => {
        let rows = "";
        let cols = "";
        for (let i = odd; i < 17; i += 2) {
          if (i < 11) {
            rows += `M${String(-193.5 + odd * 24)},${String(-188 + i * 24)} H204 `;
          }
          cols += `M${String(-188 + i * 24)},${String(-169.5 - odd * 24)} V64 `;
        }
        return [rows.trim(), cols.trim()];
      };
      const lines = [strands(0), strands(1)] as const;
      const over = mix(t.base, t.high, 0.7);
      const under = mix(t.base, t.low, 0.4);
      return wall(t, [
        ...stitch(lines[0][0], over, 9, "11 37"),
        ...stitch(lines[1][0], over, 9, "11 37"),
        ...stitch(lines[0][1], under, 9, "11 37"),
        ...stitch(lines[1][1], under, 9, "11 37"),
      ]);
    },
  },
  starsWall: {
    view: ROOM_VIEWS.starsWall,
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      const rand = createXorshift(41);
      let stars = "";
      let dots = "";
      for (let i = 0; i < 20; i++) {
        const x = -160 + (i % 5) * 80 + (rand() - 0.5) * 44;
        const y = -170 + Math.floor(i / 5) * 62 + (rand() - 0.5) * 34;
        if (i % 2 === 1) {
          dots += `M${pts(x, y)} l0.01 0 `;
        } else {
          stars += starPath(x, y, 7 + rand() * 4, rand() * 72) + " ";
        }
      }
      return wall(t, [
        ...shape(stars.trim(), t.high, {
          stroke: { color: t.high, width: 2.6 },
        }),
        ...stroke(dots.trim(), t.high, 5),
      ]);
    },
  },
  tilesWall: {
    view: ROOM_VIEWS.tilesWall,
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      const rand = createXorshift(9);
      let tiles = "";
      for (let i = 0; i < 9; i++) {
        const x = -200 + Math.floor(rand() * 10) * 40;
        const y = -200 + Math.floor(rand() * 7) * 40;
        tiles += `M${String(x)},${String(y)} h40 v40 h-40 Z `;
      }
      let grout = "";
      for (let x = -160; x < 200; x += 40) grout += `M${String(x)},-200 V76 `;
      for (let y = -160; y < 76; y += 40) grout += `M-200,${String(y)} H200 `;
      return wall(t, [
        ...shape(tiles.trim(), t.high),
        ...stroke(grout.trim(), t.low, 2.6),
      ]);
    },
  },
} as const satisfies Readonly<Partial<Record<RoomThingId, ThingDrawing>>>;
