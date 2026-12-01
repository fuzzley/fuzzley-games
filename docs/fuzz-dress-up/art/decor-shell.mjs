/**
 * The drawings of a room's shell, in the room's own units: its 7 walls and 4
 * floors, and the 6 windows, 9 wall hangings and 7 things overhead.
 */

import { body, eyes } from "./doll.mjs";
import {
  box,
  disc,
  flower,
  group,
  mix,
  oval,
  polar,
  pom,
  pts,
  r1,
  seeded,
  shape,
  star,
  starPath,
  stitch,
  stroke,
} from "./kit.mjs";

/** @import { Dye, Palette } from "./palette.mjs" */
/** @import { Drawing } from "./room-plan.mjs" */

/**
 * @typedef {object} Shades The quiet colors of a wall or a floor.
 * @property {string} base
 * @property {string} low A shade darker, for seams.
 * @property {string} high A shade lighter, for a pattern.
 */

/** Where the wall meets the floor, as the room's plan has it. */
const FLOOR = 90;

/** How much of the palette's background a wall's dye is mixed into. */
export const WALL = 0.62;

/** How much of the palette's background a floor's dye is mixed into. */
export const GROUND = 0.46;

/**
 * Returns the colors a window looks out on: dusk in a dark palette and day in
 * a light one.
 *
 * @param {Palette} p
 * @returns {{sky: string, cloud: string, hill: string, sun: string}}
 */
function outside(p) {
  return p.mode === "dark"
    ? { sky: "#3b3f80", cloud: "#9a6fa3", hill: "#28505c", sun: "#f29f63" }
    : { sky: "#bbe2f6", cloud: "#ffffff", hill: "#7dc46b", sun: "#ffd447" };
}

/**
 * Returns the shades a wall or a floor is drawn in, its dye mixed into the
 * palette's background so that a fuzzball of any color reads before it.
 *
 * @param {Dye} c
 * @param {Palette} p
 * @param {number} share How much of the background is mixed in.
 * @returns {Shades}
 */
function quiet(c, p, share) {
  const dark = p.mode === "dark";
  const base = mix(c.main, dark ? p.well : p.edge, share);
  return {
    base,
    low: mix(base, dark ? p.page : c.dark, dark ? 0.3 : 0.2),
    high: mix(base, dark ? c.light : p.panel, dark ? 0.16 : 0.36),
  };
}

/**
 * Draws a wall from the ceiling to the floor, a pattern on it and a baseboard
 * along its foot.
 *
 * @param {Shades} t
 * @param {string} [pattern]
 * @returns {string}
 */
function wall(t, pattern = "") {
  return (
    box(-200, -200, 400, FLOOR + 202, 0, t.base) +
    pattern +
    box(-200, FLOOR - 15, 400, 17, 0, t.high) +
    stitch(`M-194,${FLOOR - 8} L194,${FLOOR - 8}`, t.low, 2, "6 7")
  );
}

/**
 * Draws a floor from the wall's foot to the room's near edge, with a pattern
 * on it.
 *
 * @param {string} fill
 * @param {string} [pattern]
 * @returns {string}
 */
function floor(fill, pattern = "") {
  return box(-200, FLOOR, 400, 200 - FLOOR, 0, fill) + pattern;
}

/**
 * Draws what a pane of glass looks out on: a cloud over a hill, with the sun
 * where it is asked for and 2 stars at dusk.
 *
 * @param {Palette} p
 * @param {number} x The pane's left edge.
 * @param {number} y The pane's top.
 * @param {number} w
 * @param {number} h
 * @param {boolean} [sun]
 * @returns {string}
 */
function outlook(p, x, y, w, h, sun = false) {
  const dusk = p.mode === "dark";
  const out = outside(p);
  return (
    (sun
      ? disc(x + w * 0.3, y + h * (dusk ? 0.66 : 0.24), w * 0.17, out.sun)
      : "") +
    (dusk
      ? disc(x + w * 0.22, y + h * 0.16, 1.8, "#f4ecc6") +
        disc(x + w * 0.44, y + h * 0.4, 1.4, "#f4ecc6")
      : "") +
    box(x + w * 0.5, y + h * 0.2, w * 0.38, h * 0.1, h * 0.05, out.cloud) +
    disc(x + w * 0.66, y + h * 0.2, h * 0.085, out.cloud) +
    shape(
      `M${pts(x, y + h)} L${pts(x, y + h * 0.76)} Q${pts(x + w * 0.3, y + h * 0.58, x + w * 0.62, y + h * 0.78)} T${pts(x + w, y + h * 0.7)} L${pts(x + w, y + h)} Z`,
      out.hill,
    )
  );
}

/**
 * Draws a crescent moon, its horns to the upper right.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {string} fill
 * @returns {string}
 */
function crescent(cx, cy, radius, fill) {
  const [ax, ay] = polar(radius, 10);
  const [bx, by] = polar(radius, 110);
  const inner = radius * 0.81;
  return shape(
    `M${pts(cx + ax, cy + ay)} A${pts(radius, radius)} 0 1 0 ${pts(cx + bx, cy + by)} A${pts(inner, inner)} 0 1 1 ${pts(cx + ax, cy + ay)} Z`,
    fill,
  );
}

/**
 * Draws a ball of yarn: a disc with 3 strands wound across it.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {string} fill
 * @param {string} wound The color of its strands.
 * @param {number} turn Degrees the winding is turned.
 * @returns {string}
 */
function yarnBall(cx, cy, r, fill, wound, turn) {
  return (
    disc(cx, cy, r, fill) +
    stroke(
      `M${pts(cx - r * 0.78, cy - r * 0.4)} Q${pts(cx, cy - r * 0.86, cx + r * 0.78, cy - r * 0.4)} M${pts(cx - r * 0.88, cy + r * 0.1)} Q${pts(cx, cy - r * 0.36, cx + r * 0.88, cy + r * 0.1)} M${pts(cx - r * 0.72, cy + r * 0.54)} Q${pts(cx, cy + r * 0.14, cx + r * 0.72, cy + r * 0.54)}`,
      wound,
      r * 0.14,
      `transform="rotate(${turn} ${r1(cx)} ${r1(cy)})"`,
    )
  );
}

/**
 * Returns a place along a string that hangs from two ends at one height, and
 * how steeply the string runs there.
 *
 * @param {number} t How far along it, from 0 to 1.
 * @param {number} from Its left end.
 * @param {number} to Its right end.
 * @param {number} top The height of its ends.
 * @param {number} sag How far its middle hangs below its ends.
 * @returns {{x: number, y: number, slope: number}}
 */
function along(t, from, to, top, sag) {
  return {
    x: from + (to - from) * t,
    y: top + 4 * sag * t * (1 - t),
    slope: (4 * sag * (1 - 2 * t)) / (to - from),
  };
}

/** The path of a paper bat about its own middle, 46 units from tip to tip. */
const BAT =
  "M0,-4 L3.4,-10 L6,-4 Q14,-11 23,-5 Q18,-1 17,6 Q13,2 9,7 Q6,5 0,11 Q-6,5 -9,7 Q-13,2 -17,6 Q-18,-1 -23,-5 Q-14,-11 -6,-4 L-3.4,-10 Z";

/** @type {Record<string, Drawing>} */
export const DRAWINGS = {
  paint: {
    view: [0, 8, 84],
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      return wall(t, stitch("M-194,-176 L194,-176", t.low, 2, "6 7"));
    },
  },
  stripes: {
    view: [0, 8, 84],
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      let d = "";
      for (let x = -190; x < 200; x += 40) d += `M${x},-200 h20 v280 h-20 Z `;
      return wall(t, shape(d.trim(), t.high));
    },
  },
  dots: {
    view: [0, 8, 84],
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      let d = "";
      for (let row = 0; row < 7; row++) {
        for (let x = row % 2 ? -198 : -176; x < 200; x += 44) {
          d += `M${x},${-180 + row * 38} l0.01 0 `;
        }
      }
      return wall(t, stroke(d.trim(), t.high, 13));
    },
  },
  panels: {
    view: [0, 8, 84],
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      let boards = "";
      for (let x = -194; x < 200; x += 80) {
        boards +=
          box(x, -188, 68, 170, 9, t.high) + box(x, 2, 68, 62, 9, t.high);
      }
      return wall(t, boards + stitch("M-194,-8 L194,-8", t.low, 2, "6 7"));
    },
  },
  woven: {
    view: [0, 8, 84],
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      // A strand is one dashed line, a dash and a gap to every 2 cells, and
      // every other strand starts a cell later, so 4 paths draw the weave.
      const lines = [0, 1].map((odd) => {
        let rows = "";
        let cols = "";
        for (let i = odd; i < 17; i += 2) {
          if (i < 11) rows += `M${-193.5 + odd * 24},${-188 + i * 24} H204 `;
          cols += `M${-188 + i * 24},${-169.5 - odd * 24} V64 `;
        }
        return [rows.trim(), cols.trim()];
      });
      const over = mix(t.base, t.high, 0.7);
      const under = mix(t.base, t.low, 0.4);
      return wall(
        t,
        stitch(lines[0][0], over, 9, "11 37") +
          stitch(lines[1][0], over, 9, "11 37") +
          stitch(lines[0][1], under, 9, "11 37") +
          stitch(lines[1][1], under, 9, "11 37"),
      );
    },
  },
  starsWall: {
    view: [0, 8, 84],
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      const rand = seeded(41);
      let stars = "";
      let dots = "";
      for (let i = 0; i < 20; i++) {
        const x = -160 + (i % 5) * 80 + (rand() - 0.5) * 44;
        const y = -170 + Math.floor(i / 5) * 62 + (rand() - 0.5) * 34;
        if (i % 2) dots += `M${pts(x, y)} l0.01 0 `;
        else stars += starPath(x, y, 7 + rand() * 4, rand() * 72) + " ";
      }
      return wall(
        t,
        shape(
          stars.trim(),
          t.high,
          `stroke="${t.high}" stroke-width="2.6" stroke-linejoin="round"`,
        ) + stroke(dots.trim(), t.high, 5),
      );
    },
  },
  tilesWall: {
    view: [0, 8, 84],
    draw: (c, p) => {
      const t = quiet(c, p, WALL);
      const rand = seeded(9);
      let tiles = "";
      for (let i = 0; i < 9; i++) {
        tiles += `M${-200 + Math.floor(rand() * 10) * 40},${-200 + Math.floor(rand() * 7) * 40} h40 v40 h-40 Z `;
      }
      let grout = "";
      for (let x = -160; x < 200; x += 40) grout += `M${x},-200 V76 `;
      for (let y = -160; y < 76; y += 40) grout += `M-200,${y} H200 `;
      return wall(
        t,
        shape(tiles.trim(), t.high) + stroke(grout.trim(), t.low, 2.6),
      );
    },
  },

  boards: {
    view: [0, 145, 55],
    draw: (c, p) => {
      const t = quiet(c, p, GROUND);
      return floor(
        t.base,
        shape(
          "M-200,90 h130 v22 h-130 Z M40,112 h160 v22 h-160 Z M-40,134 h200 v22 h-200 Z M-200,178 h210 v22 h-210 Z",
          mix(t.base, t.high, 0.6),
        ) +
          stroke(
            "M-200,112 H200 M-200,134 H200 M-200,156 H200 M-200,178 H200 M-70,90 v22 M130,90 v22 M-150,112 v22 M40,112 v22 M-40,134 v22 M160,134 v22 M-120,156 v22 M80,156 v22 M10,178 v22 M170,178 v22",
            t.low,
            2,
          ),
      );
    },
  },
  checkers: {
    view: [0, 145, 55],
    draw: (c, p) => {
      const t = quiet(c, p, GROUND);
      const side = 400 / 14;
      let d = "";
      for (let row = 0; row < 4; row++) {
        for (let col = row % 2; col < 14; col += 2) {
          d += `M${pts(-200 + col * side, 90 + row * 27.5)} h${r1(side)} v27.5 h${r1(-side)} Z `;
        }
      }
      return floor(
        mix(t.base, t.high, 0.8),
        shape(d.trim(), mix(t.base, t.low, 0.8)),
      );
    },
  },
  carpet: {
    view: [0, 145, 55],
    draw: (c, p) => {
      const t = quiet(c, p, GROUND);
      const rand = seeded(23);
      const flecks = ["", ""];
      for (let i = 0; i < 60; i++) {
        const x = -198 + (i % 15) * 27 + rand() * 18;
        const y = 97 + Math.floor(i / 15) * 27 + rand() * 18;
        flecks[i % 2] += `M${pts(x, y)} l0.01 0 `;
      }
      return floor(
        t.base,
        stroke(flecks[0].trim(), mix(t.base, t.low, 0.5), 4) +
          stroke(flecks[1].trim(), mix(t.base, t.high, 0.8), 4),
      );
    },
  },
  mat: {
    view: [0, 145, 55],
    draw: (c, p) => {
      const t = quiet(c, p, GROUND);
      const rows = [0, 1].map((odd) =>
        [0, 1, 2, 3, 4, 5, 6, 7]
          .filter((row) => row % 2 === odd)
          .map((row) => `M${-196 - odd * 24},${r1(96.9 + row * 13.75)} H224`)
          .join(" "),
      );
      return floor(
        mix(t.base, t.low, 0.5),
        stitch(rows[0], mix(t.base, t.high, 0.6), 9.5, "32 16") +
          stitch(rows[1], t.base, 9.5, "32 16"),
      );
    },
  },

  squareWindow: {
    view: [-108, -98, 64],
    draw: (c, p) => {
      const at = (/** @type {number} */ side, /** @type {number} */ out) =>
        r1(-108 + side * out);
      const curtain = (/** @type {number} */ s) =>
        shape(
          `M${at(s, 56)},-150 L${at(s, 12)},-150 C${at(s, 14)},-126 ${at(s, 30)},-104 ${at(s, 46)},-94 C${at(s, 40)},-78 ${at(s, 36)},-60 ${at(s, 38)},-42 L${at(s, 56)},-42 Z`,
          c.main,
        ) +
        stitch(
          `M${at(s, 34)},-144 C${at(s, 36)},-126 ${at(s, 43)},-110 ${at(s, 50)},-101`,
          c.dark,
        ) +
        stroke(`M${at(s, 45)},-93 L${at(s, 56)},-93`, c.dark, 5) +
        stroke(`M${at(s, 41)},-46 L${at(s, 54)},-46`, c.light, 3.4);
      return (
        box(-150, -146, 84, 92, 5, p.felt.cream) +
        box(-143, -139, 70, 78, 2, outside(p).sky) +
        outlook(p, -143, -139, 70, 78) +
        box(-110.5, -139, 5, 78, 0, p.felt.cream) +
        box(-143, -102.5, 70, 5, 0, p.felt.cream) +
        box(-156, -57, 96, 9, 4, p.felt.oat) +
        stroke("M-164,-150 L-52,-150", p.felt.wood, 5) +
        disc(-164, -150, 4.5, p.felt.wood) +
        disc(-52, -150, 4.5, p.felt.wood) +
        curtain(-1) +
        curtain(1)
      );
    },
  },
  roundWindow: {
    view: [-108, -98, 62],
    draw: (c, p) => {
      const out = outside(p);
      return (
        disc(-108, -98, 58, c.main) +
        stitch(
          "M-160.5,-98 a52.5,52.5 0 1 0 105,0 a52.5,52.5 0 1 0 -105,0",
          c.dark,
        ) +
        disc(-108, -98, 46, out.sky) +
        box(-112, -128, 30, 8, 4, out.cloud) +
        disc(-100, -128, 7, out.cloud) +
        shape(
          "M-150.2,-79.2 Q-128,-96 -106,-82 T-65.8,-79.2 A46,46 0 0 1 -150.2,-79.2 Z",
          out.hill,
        ) +
        stroke("M-108,-144 V-52 M-154,-98 H-62", c.main, 5) +
        disc(-108, -98, 11, c.main) +
        disc(-108, -98, 5.5, c.light)
      );
    },
  },
  archedWindow: {
    view: [-108, -95, 59],
    draw: (c, p) =>
      shape("M-150,-46 V-108 A42,42 0 0 1 -66,-108 V-46 Z", c.main) +
      shape("M-141,-54 V-108 A33,33 0 0 1 -75,-108 V-54 Z", outside(p).sky) +
      outlook(p, -141, -106, 66, 52) +
      stroke(
        "M-108,-140 V-54 M-141,-108 H-75 M-108,-108 L-131,-131 M-108,-108 L-85,-131",
        c.main,
        4.5,
      ) +
      stitch("M-145.5,-56 V-108 A37.5,37.5 0 0 1 -70.5,-108 V-56", c.dark, 2) +
      box(-158, -51, 100, 11, 5.5, c.dark),
  },
  shutters: {
    view: [-108, -98, 66],
    draw: (c, p) => {
      let slats = "";
      for (let y = -139; y < -60; y += 13) {
        slats += `M-164,${y} h16 M-68,${y} h16 `;
      }
      return (
        box(-140, -150, 64, 98, 5, p.felt.cream) +
        box(-134, -144, 52, 86, 2, outside(p).sky) +
        outlook(p, -134, -144, 52, 86, true) +
        box(-134, -103.5, 52, 5, 0, p.felt.cream) +
        box(-146, -55, 76, 9, 4, p.felt.oat) +
        box(-170, -150, 28, 98, 5, c.main) +
        box(-74, -150, 28, 98, 5, c.main) +
        stroke(slats.trim(), c.dark, 4)
      );
    },
  },
  moonWindow: {
    view: [-108, -98, 60],
    draw: (c, p) => {
      // It is night in this window in either palette, a lighter one by day.
      const night = p.mode === "dark" ? "#1c2350" : "#35438a";
      const moon = p.mode === "dark" ? "#f4e7b4" : "#fff0b8";
      return (
        box(-160, -154, 104, 102, 28, c.main) +
        stitch(
          "M-132,-149.5 H-84 A23.5,23.5 0 0 1 -60.5,-126 V-80 A23.5,23.5 0 0 1 -84,-56.5 H-132 A23.5,23.5 0 0 1 -155.5,-80 V-126 A23.5,23.5 0 0 1 -132,-149.5 Z",
          c.dark,
          2,
        ) +
        box(-151, -145, 86, 84, 19, night) +
        crescent(-116, -104, 24, moon) +
        star(-82, -126, 7, moon, 8) +
        star(-78, -84, 4.5, moon, -10) +
        disc(-132, -134, 1.8, "#dfe6fb") +
        disc(-96, -72, 1.6, "#dfe6fb") +
        box(-164, -54, 112, 11, 5.5, c.dark)
      );
    },
  },
  windowBox: {
    view: [-108, -98, 61],
    draw: (c, p) => {
      const leaf = mix(p.felt.leaf, p.felt.night, 0.34);
      return (
        box(-146, -156, 76, 84, 5, p.felt.cream) +
        box(-140, -150, 64, 72, 2, outside(p).sky) +
        outlook(p, -140, -150, 64, 72) +
        box(-110.5, -150, 5, 72, 0, p.felt.cream) +
        stroke(
          "M-144,-70 l0.01 0 M-126,-74 l0.01 0 M-108,-71 l0.01 0 M-90,-74 l0.01 0 M-72,-70 l0.01 0",
          leaf,
          20,
        ) +
        flower(-138, -82, 9, p.felt.white, p.felt.gold) +
        flower(-108, -87, 10, p.felt.red, p.felt.gold) +
        flower(-79, -82, 9, p.felt.gold, p.felt.white) +
        box(-154, -66, 92, 25, 7, c.main) +
        box(-160, -70, 104, 10, 5, c.dark) +
        stitch("M-146,-50 L-70,-50", c.dark)
      );
    },
  },

  tapestry: {
    view: [110, -110, 52],
    draw: (c, p) => {
      let fringe = "";
      for (let x = 74; x < 148; x += 8) fringe += `M${x},-80 V-65 `;
      return (
        stroke("M68,-143 L110,-155 L152,-143", p.felt.taupe, 2.2) +
        disc(110, -155, 3, p.felt.steel) +
        stroke(fringe.trim(), c.light, 3.4) +
        box(70, -142, 80, 62, 2, c.main) +
        box(70, -134, 80, 7, 0, c.light) +
        box(70, -95, 80, 7, 0, c.light) +
        shape("M110,-126 L130,-111 L110,-96 L90,-111 Z", c.light) +
        shape("M110,-119 L119,-111 L110,-103 L101,-111 Z", c.dark) +
        disc(80, -111, 3.5, c.dark) +
        disc(140, -111, 3.5, c.dark) +
        stitch("M72,-122.5 H148 M72,-99.5 H148", c.dark, 2, "4 5") +
        box(62, -146, 96, 7, 3.5, p.felt.wood)
      );
    },
  },
  portrait: {
    view: [110, -106, 54],
    draw: (c, p) =>
      box(68, -156, 84, 100, 9, c.main) +
      stitch("M73.5,-150.5 H146.5 V-61.5 H73.5 Z", c.dark, 2, "4 5") +
      box(79, -145, 62, 78, 4, p.felt.cream) +
      shape(
        "M79,-84 H141 V-71 Q141,-67 137,-67 H83 Q79,-67 79,-71 Z",
        p.felt.oat,
      ) +
      group(
        "translate(110 -108) scale(0.25)",
        body({
          cut: "round",
          charge: 1,
          dye: p.dyes[c.id === "violet" ? "teal" : "violet"],
        }) + eyes("rest", p),
      ),
  },
  clock: {
    view: [110, -106, 50],
    draw: (c, p) => {
      const marks = (/** @type {number[]} */ hours) =>
        hours
          .map((hour) => {
            const [x, y] = polar(29, hour * 30);
            return `M${pts(110 + x, -106 + y)} l0.01 0`;
          })
          .join(" ");
      return (
        disc(110, -106, 46, c.main) +
        stitch(
          "M68.5,-106 a41.5,41.5 0 1 0 83,0 a41.5,41.5 0 1 0 -83,0",
          c.dark,
          2,
        ) +
        disc(110, -106, 37, p.felt.cream) +
        stroke(marks([0, 3, 6, 9]), c.dark, 5.4) +
        stroke(marks([1, 2, 4, 5, 7, 8, 10, 11]), c.dark, 2.8) +
        stroke("M110,-106 L110,-130", p.felt.night, 3.6) +
        stroke("M110,-106 L124.7,-97.5", p.felt.night, 5) +
        disc(110, -106, 4.5, c.main)
      );
    },
  },
  yarnShelf: {
    view: [111, -105, 57],
    draw: (c, p) =>
      shape(
        "M70,-83 L86,-83 L70,-67 Z M150,-83 L134,-83 L150,-67 Z",
        mix(p.felt.wood, p.felt.night, 0.3),
        `stroke="${mix(p.felt.wood, p.felt.night, 0.3)}" stroke-width="3" stroke-linejoin="round"`,
      ) +
      stroke("M150,-96 C163,-92 166,-82 160,-70", c.dark, 2.6) +
      yarnBall(96, -131, 13, p.felt.cream, p.felt.oat, 24) +
      yarnBall(78, -108, 17, c.main, c.dark, -18) +
      yarnBall(110, -105, 14, c.light, c.main, 30) +
      yarnBall(141, -109, 18, c.dark, mix(c.dark, p.felt.night, 0.4), -8) +
      box(58, -91, 104, 9, 4.5, p.felt.wood),
  },
  bunting: {
    view: [112, -122, 60],
    draw: (c, p) =>
      stroke("M60,-148 Q112,-104 164,-148", p.felt.taupe, 2.4) +
      [c.main, c.light, c.dark, c.light, c.main]
        .map((fill, i) => {
          const { x, y, slope } = along(0.1 + i * 0.2, 60, 164, -148, 22);
          return shape(
            `M${pts(x - 9.5, y - 9.5 * slope)} L${pts(x + 9.5, y + 9.5 * slope)} L${pts(x, y + 33)} Z`,
            fill,
            `stroke="${fill}" stroke-width="3" stroke-linejoin="round"`,
          );
        })
        .join("") +
      disc(60, -148, 4, p.felt.steel) +
      disc(164, -148, 4, p.felt.steel),
  },
  mirror: {
    view: [110, -105, 56],
    draw: (c, p) =>
      pom(110, -148, 9, c.light, 7) +
      disc(110, -59, 4.5, c.light) +
      disc(71, -104, 5, c.light) +
      disc(149, -104, 5, c.light) +
      oval(110, -104, 39, 46, c.main) +
      stitch(
        "M75.5,-104 a34.5,41.5 0 1 0 69,0 a34.5,41.5 0 1 0 -69,0",
        c.dark,
        2,
      ) +
      oval(
        110,
        -104,
        30,
        37,
        mix(p.felt.glass, p.well, p.mode === "dark" ? 0.3 : 0.1),
      ) +
      stroke("M95,-110 L111,-129 M103,-100 L117,-117", p.felt.white, 4),
  },
  cobweb: {
    view: [106, -108, 55],
    draw: (c, p) => {
      const reach = [48, 54, 52, 50, 46, 52, 54, 50].map((r) => r * 0.88);
      const at = (/** @type {number} */ i, /** @type {number} */ share) => {
        const [x, y] = polar(reach[i % 8] * share, 10 + (i % 8) * 45);
        return [104 + x, -112 + y];
      };
      let d = "";
      for (let i = 0; i < 8; i++) {
        d += `M104,-112 L${at(i, 1).map(Math.round).join(",")} `;
      }
      for (const share of [0.34, 0.64, 0.94]) {
        d += `M${at(0, share).map(Math.round).join(",")} `;
        for (let i = 0; i < 8; i++) {
          const [ax, ay] = at(i, share);
          const [bx, by] = at(i + 1, share);
          d += `Q${[104 + ((ax + bx) / 2 - 104) * 0.8, -112 + ((ay + by) / 2 + 112) * 0.8, bx, by].map(Math.round).join(",")} `;
        }
      }
      d += "M149,-104 V-76";
      return (
        stroke(d, c.dark, 4) +
        stroke(d, c.main, 2) +
        stroke(
          "M142,-73 L149,-70 L156,-73 M141,-66 L149,-69 L157,-66 M143,-60 L149,-67 L155,-60",
          p.felt.steel,
          2,
        ) +
        disc(149, -69, 6.5, p.felt.steel) +
        disc(146.6, -70, 1.5, p.eye) +
        disc(151.4, -70, 1.5, p.eye)
      );
    },
  },
  pennant: {
    view: [113, -108, 56],
    draw: (c, p) =>
      shape(
        "M63,-152 L164,-128 L63,-104 Z",
        c.main,
        `stroke="${c.main}" stroke-width="4" stroke-linejoin="round"`,
      ) +
      shape("M62,-152.5 L75,-149.5 L75,-106.5 L62,-103.5 Z", p.felt.cream) +
      star(94, -128, 9, c.light) +
      stitch("M82,-143 L148,-127.5 M82,-113 L148,-128.5", c.dark, 2, "4 5") +
      shape("M124,-112 L136,-112 L143,-88 L133,-84 Z", c.main) +
      shape("M144,-112 L156,-112 L147,-84 L137,-88 Z", c.dark) +
      disc(140, -75, 12, p.felt.gold) +
      star(140, -75, 6.5, p.felt.cream),
  },
  starMap: {
    view: [110, -108, 54],
    draw: (c, p) =>
      box(64, -150, 92, 84, 3, mix(c.main, p.eye, 0.6)) +
      stitch(
        "M72,-86 L86,-103 L101,-98 L114,-116 L131,-123 L146,-106 L133,-90 L114,-116",
        c.light,
        2,
        "3 4",
      ) +
      stroke(
        "M72,-86 l0.01 0 M86,-103 l0.01 0 M101,-98 l0.01 0 M114,-116 l0.01 0 M146,-106 l0.01 0 M133,-90 l0.01 0",
        p.felt.cream,
        6.4,
      ) +
      star(131, -123, 7.5, p.felt.gold) +
      stroke(
        "M72,-138 l0.01 0 M95,-132 l0.01 0 M148,-139 l0.01 0 M149,-79 l0.01 0 M96,-77 l0.01 0 M118,-140 l0.01 0",
        p.felt.cream,
        3,
      ) +
      crescent(80, -122, 8, p.felt.cream) +
      box(60, -154, 100, 7, 3.5, p.felt.wood) +
      box(60, -69, 100, 7, 3.5, p.felt.wood),
  },

  pendant: {
    view: [0, -159, 45],
    draw: (c, p) =>
      stroke("M0,-200 V-166", p.felt.taupe, 2.6) +
      disc(0, -126, 9, p.spark) +
      shape(
        "M-36,-128 C-36,-152 -18,-164 0,-164 C18,-164 36,-152 36,-128 Z",
        c.main,
      ) +
      box(-39, -134, 78, 9, 4.5, c.dark) +
      box(-6, -171, 12, 9, 3, c.dark),
  },
  paperLantern: {
    view: [0, -159, 45],
    draw: (c, p) =>
      stroke("M0,-200 V-186", p.felt.taupe, 2.6) +
      stroke("M0,-128 V-119", c.dark, 4.4) +
      oval(0, -157, 37, 29, c.main) +
      oval(-15, -166, 6, 10, c.light, 24) +
      stroke(
        "M-33,-169 Q0,-162 33,-169 M-37,-157 Q0,-149 37,-157 M-33,-145 Q0,-137 33,-145",
        c.dark,
        2.2,
      ) +
      box(-10, -190, 20, 7, 2.5, p.felt.wood) +
      box(-8, -131, 16, 6, 2.5, p.felt.wood),
  },
  starMobile: {
    view: [0, -160, 55],
    draw: (c, p) =>
      stroke(
        "M0,-200 V-187 M-42,-182 V-170 M-21,-185.5 V-140 M0,-187 V-162 M21,-185.5 V-136 M42,-182 V-168",
        p.felt.taupe,
        1.8,
      ) +
      stroke("M-46,-181 Q0,-193 46,-181", p.felt.wood, 4.4) +
      star(-42, -164, 9, c.main, -8) +
      star(-21, -132, 9, c.light, 14) +
      crescent(-2, -151, 11, p.felt.straw) +
      star(21, -128, 9, c.light, -12) +
      star(42, -162, 9, c.main, 10),
  },
  hangingPlant: {
    view: [0, -159, 47],
    draw: (c, p) =>
      stroke(
        "M0,-200 V-188 L-24,-152 M0,-188 L24,-152 M0,-188 V-152",
        p.felt.taupe,
        2.2,
      ) +
      stroke(
        "M-20,-152 C-34,-152 -40,-138 -37,-124 M20,-152 C33,-154 41,-144 39,-131",
        c.dark,
        2.6,
      ) +
      shape("M-26,-154 L26,-154 L20,-128 Q0,-123 -20,-128 Z", p.felt.oat) +
      box(-29, -157, 58, 9, 4.5, p.felt.taupe) +
      oval(-13, -162, 12, 7, c.main, -32) +
      oval(13, -163, 12, 7, c.main, 32) +
      oval(0, -168, 7, 12, c.light) +
      oval(-33, -148, 7, 4.5, c.main, 40) +
      oval(-39, -136, 7, 4.5, c.light, -70) +
      oval(-37, -123, 7, 4.5, c.main, 70) +
      oval(32, -150, 7, 4.5, c.main, -30) +
      oval(40, -141, 7, 4.5, c.light, 70) +
      oval(39, -129, 7, 4.5, c.main, -80),
  },
  flags: {
    view: [0, -170, 67],
    draw: (c, p) =>
      stroke("M-62,-200 Q0,-144 62,-200", p.felt.taupe, 2.4) +
      [0, 1, 2, 3, 4]
        .map((i) => {
          const { x, y, slope } = along(0.1 + i * 0.2, -62, 62, -200, 28);
          const lean = slope * 10;
          const side = (/** @type {number} */ s, /** @type {number} */ down) =>
            pts(x + s * 10, y + s * lean + down);
          return (
            shape(
              `M${side(-1, 0)} L${side(1, 0)} L${side(1, 32)} L${pts(x, y + 24)} L${side(-1, 32)} Z`,
              i % 2 ? c.light : c.main,
            ) +
            shape(
              `M${side(-1, 8)} L${side(1, 8)} L${side(1, 14)} L${side(-1, 14)} Z`,
              i % 2 ? c.main : c.light,
            )
          );
        })
        .join(""),
  },
  chandelier: {
    view: [0, -160, 55],
    draw: (c, p) =>
      stitch("M0,-200 V-186", c.dark, 3, "3 5") +
      stroke(
        "M0,-146 C-7,-130 -20,-132 -20,-158 M0,-146 C7,-130 20,-132 20,-158 M0,-146 C-16,-116 -44,-124 -44,-158 M0,-146 C16,-116 44,-124 44,-158",
        c.main,
        4.6,
      ) +
      box(-4.5, -188, 9, 46, 4.5, c.main) +
      disc(0, -139, 7.5, c.main) +
      disc(0, -128, 4, c.light) +
      [-44, -20, 20, 44]
        .map(
          (x) =>
            box(x - 3.5, -177, 7, 16, 2, p.felt.cream) +
            oval(x, -183, 3.4, 5.4, p.spark) +
            box(x - 7.5, -164, 15, 6, 3, c.dark),
        )
        .join("") +
      disc(-31, -122, 3.4, c.light) +
      disc(31, -122, 3.4, c.light),
  },
  paperBats: {
    view: [0, -161, 63],
    draw: (c, p) =>
      stroke(
        "M-38,-200 V-178 M0,-200 V-142 M38,-200 V-170",
        p.felt.steel,
        1.8,
      ) +
      [
        [-38, -171, 0.95, -8],
        [0, -134, 1.15, 5],
        [38, -163, 0.9, 10],
      ]
        .map(([x, y, size, turn]) =>
          group(
            `translate(${x} ${y}) rotate(${turn}) scale(${size})`,
            shape(BAT, c.main) +
              disc(-2.6, 0.5, 1.5, c.light) +
              disc(2.6, 0.5, 1.5, c.light),
          ),
        )
        .join(""),
  },
};
