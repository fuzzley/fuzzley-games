/**
 * The 27 things that lie or stand on a room's floor: 7 rugs, 11 pieces of
 * furniture for the left of the floor and 9 smaller pieces for its right
 * corner, each cut from flat felt and drawn in the room's own units at the
 * place its spot gives it.
 */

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
 * Draws the flat shadow a standing piece casts on the floor.
 *
 * @param {Palette} p
 * @param {number} cx
 * @param {number} half Half the shadow's width.
 * @returns {string}
 */
function shadow(p, cx, half) {
  return oval(
    cx,
    154,
    half,
    6,
    p.mode === "dark" ? "#050a14" : "#3a4658",
    0,
    'opacity="0.2"',
  );
}

/**
 * Draws a filled shape with its corners rounded off.
 *
 * @param {string} d
 * @param {string} fill
 * @param {number} [round] How wide the rounding is.
 * @returns {string}
 */
function soft(d, fill, round = 5) {
  return shape(
    d,
    fill,
    `stroke="${fill}" stroke-width="${round}" stroke-linejoin="round"`,
  );
}

/**
 * Returns the path of an oval, for a row of stitches to follow.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @returns {string}
 */
function ring(cx, cy, rx, ry) {
  return `M${pts(cx - rx, cy)} a${pts(rx, ry)} 0 1 0 ${pts(2 * rx, 0)} a${pts(rx, ry)} 0 1 0 ${pts(-2 * rx, 0)}`;
}

/**
 * Draws an oval rug in its dye, a darker edge showing along its near side.
 *
 * @param {Dye} c
 * @param {number} rx
 * @param {number} ry
 * @returns {string}
 */
function mat(c, rx, ry) {
  return oval(0, 156, rx + 2, ry + 1, c.dark) + oval(0, 154, rx, ry, c.main);
}

/**
 * Returns a place on a rug that lies as a flat band, its far edge shorter
 * than its near one.
 *
 * @param {number} across From -1 at its left end to 1 at its right.
 * @param {number} toward From 0 at its far edge to 1 at its near one.
 * @returns {string}
 */
function onBand(across, toward) {
  return pts(across * (104 + 16 * toward), 127 + 56 * toward);
}

/**
 * Returns the path of a piece of a rug that lies as a flat band.
 *
 * @param {number} from Its left side, from -1 to 1 across the rug.
 * @param {number} to Its right side.
 * @param {number} [far] Its far side, from 0 to 1 toward the near edge.
 * @param {number} [near] Its near side.
 * @returns {string}
 */
function patch(from, to, far = 0, near = 1) {
  return `M${onBand(from, far)} L${onBand(to, far)} L${onBand(to, near)} L${onBand(from, near)} Z`;
}

/**
 * Draws a leaf that grows from a place, straight up before it is turned.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} long
 * @param {number} wide
 * @param {number} turn Degrees clockwise.
 * @param {string} fill
 * @returns {string}
 */
function leaf(x, y, long, wide, turn, fill) {
  return shape(
    `M0,0 C${pts(-wide, -long * 0.3, -wide, -long * 0.8, 0, -long)} C${pts(wide, -long * 0.8, wide, -long * 0.3)} 0,0 Z`,
    fill,
    `transform="translate(${x} ${y}) rotate(${turn})"`,
  );
}

/**
 * Draws a clay pot, its rim's top at y = 108 and its foot on the floor.
 *
 * @param {Palette} p
 * @param {number} cx
 * @returns {string}
 */
function pot(p, cx) {
  const clay = mix(p.felt.wood, p.felt.red, 0.4);
  return (
    soft(
      `M${cx - 19},118 L${cx + 19},118 L${cx + 14},150 L${cx - 14},150 Z`,
      clay,
      4,
    ) + box(cx - 24, 108, 48, 13, 5, mix(clay, p.felt.white, 0.22))
  );
}

/**
 * Draws a ball of yarn.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {string} fill
 * @param {string} wrap The color of the strands wound round it.
 * @returns {string}
 */
function yarn(cx, cy, radius, fill, wrap) {
  const r = radius;
  return (
    disc(cx, cy, r, fill) +
    stroke(
      `M${pts(cx - r * 0.78, cy - r * 0.3)} Q${pts(cx - r * 0.1, cy - r * 0.9, cx + r * 0.66, cy - r * 0.5)} M${pts(cx - r * 0.84, cy + r * 0.24)} Q${pts(cx, cy - r * 0.5, cx + r * 0.86, cy + r * 0.08)} M${pts(cx - r * 0.5, cy + r * 0.7)} Q${pts(cx + r * 0.2, cy + r * 0.2, cx + r * 0.7, cy + r * 0.56)}`,
      wrap,
      r * 0.13,
    )
  );
}

/**
 * Draws a soccer ball.
 *
 * @param {Palette} p
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @returns {string}
 */
function soccerBall(p, cx, cy, radius) {
  let spots = "";
  for (let i = 0; i < 5; i++) {
    const [x, y] = polar(radius * 0.76, i * 72 + 36);
    spots += `M${pts(cx + x, cy + y)} l0.01 0 `;
  }
  return (
    disc(cx, cy, radius, p.felt.white) +
    stroke(spots.trim(), p.felt.night, radius * 0.36) +
    shape(starPath(cx, cy, radius * 0.42, 0, 5, 0.81), p.felt.night)
  );
}

/**
 * The rugs, each lying flat in the middle of the floor, under the fuzzball.
 *
 * @type {Record<string, Drawing>}
 */
const RUGS = {
  roundRug: {
    view: [0, 154, 134],
    draw: (c) =>
      mat(c, 120, 30) +
      oval(0, 154, 94, 22.5, c.light) +
      oval(0, 154, 80, 18.5, c.main) +
      stitch(ring(0, 154, 107, 26), c.dark, 2),
  },
  braided: {
    view: [0, 154, 134],
    draw: (c, p) =>
      [
        [c.main, c.dark],
        [p.felt.cream, c.light],
        [c.dark, c.main],
        [c.light, p.felt.cream],
        [c.main, c.dark],
      ]
        .map(([fill, twist], i) => {
          const rx = 124 - i * 23;
          const ry = 33 - i * 6.1;
          return (
            oval(0, 154, rx, ry, fill) +
            stitch(ring(0, 154, rx - 11.5, ry - 3.1), twist, 3, "7 7")
          );
        })
        .join(""),
  },
  runner: {
    view: [0, 154, 134],
    draw: (c, p) => {
      let light = "";
      let dark = "";
      for (let i = 1; i < 11; i += 2) {
        const stripe = patch((i * 2) / 11 - 1, ((i + 1) * 2) / 11 - 1);
        if (i % 4 === 1) light += stripe;
        else dark += stripe;
      }
      const fringe = [0.08, 0.29, 0.5, 0.71, 0.92]
        .map((s) => `M${onBand(-1, s)} h-8 M${onBand(1, s)} h8`)
        .join(" ");
      return (
        stroke(fringe, p.felt.cream, 3.4) +
        soft(patch(-1, 1), c.main, 4) +
        shape(light, c.light) +
        shape(dark, c.dark)
      );
    },
  },
  starRug: {
    view: [0, 154, 134],
    draw: (c, p) =>
      mat(c, 124, 32) +
      oval(0, 154, 111, 27.5, p.felt.night) +
      group(
        "translate(0 154) scale(1 0.46)",
        star(0, 0, 54, c.main) +
          star(-80, 4, 14, c.light, 16) +
          star(80, -4, 14, c.light, -12) +
          disc(-58, -30, 4, c.light) +
          disc(60, 28, 4, c.light),
      ),
  },
  flowerRug: {
    view: [0, 154, 134],
    draw: (c, p) => {
      let petals = "";
      for (let i = 0; i < 8; i++) {
        const [x, y] = polar(72, i * 45);
        petals += oval(x, y, 29, 50, c.main, i * 45);
      }
      return (
        group(
          "translate(0 154) scale(1 0.28)",
          petals + disc(0, 0, 44, p.felt.gold),
        ) + stitch(ring(0, 154, 56, 15.5), c.dark, 2)
      );
    },
  },
  patchwork: {
    view: [0, 154, 134],
    draw: (c, p) => {
      const fills = [c.main, p.felt.cream, c.dark, c.light];
      const cut = ["", "", "", ""];
      [0, 1, 2, 3, 0, 1, 3, 2, 0, 1, 2, 3].forEach((fill, i) => {
        const col = i % 6;
        cut[fill] +=
          i < 6
            ? patch(col / 3 - 1, (col + 1) / 3 - 1, 0, 0.46)
            : patch(col / 3 - 1, (col + 1) / 3 - 1, 0.46, 1);
      });
      let seams = `M${onBand(-1, 0.46)} L${onBand(1, 0.46)}`;
      for (let col = 1; col < 6; col++) {
        seams += ` M${onBand(col / 3 - 1, 0)} L${onBand(col / 3 - 1, 1)}`;
      }
      return (
        soft(patch(-1, 1), c.dark, 6) +
        cut.map((d, i) => shape(d, fills[i])).join("") +
        stitch(seams, mix(c.dark, p.felt.night, 0.45), 2, "4 5")
      );
    },
  },
  shag: {
    view: [0, 154, 134],
    draw: (c) => {
      const rand = seeded(11);
      let tufts = "";
      for (let i = 0; i < 44; i++) {
        const a = ((i + rand() * 0.6) / 44) * 2 * Math.PI;
        const out = 7 + rand() * 6;
        tufts += `M${pts(Math.cos(a) * 108, 154 + Math.sin(a) * 23)} l${pts(Math.cos(a) * out, Math.sin(a) * out * 0.6 + 1.5)} `;
      }
      let locks = "";
      for (let i = 0; i < 14; i++) {
        const [x, y] = polar(Math.sqrt(rand()) * 0.84, rand() * 360);
        locks += `M${pts(x * 104, 152 + y * 20)} l${pts(rand() * 6 - 3, 5)} `;
      }
      return (
        mat(c, 110, 24) +
        stroke(tufts.trim(), c.main, 6.5) +
        stroke(locks.trim(), c.dark, 2.6)
      );
    },
  },
};

/**
 * The furniture, each piece standing at the left of the floor.
 *
 * @type {Record<string, Drawing>}
 */
const FURNITURE = {
  sofa: {
    view: [-134, 110, 70],
    draw: (c, p) =>
      shadow(p, -134, 66) +
      box(-186, 142, 10, 12, 3, p.felt.wood) +
      box(-92, 142, 10, 12, 3, p.felt.wood) +
      box(-186, 70, 104, 70, 20, c.main) +
      stitch("M-134,80 V104", c.dark) +
      box(-176, 126, 84, 22, 5, c.dark) +
      box(-170, 106, 35, 24, 8, c.light) +
      box(-133, 106, 35, 24, 8, c.light) +
      box(-197, 96, 28, 52, 13, c.main) +
      box(-99, 96, 28, 52, 13, c.main) +
      stitch("M-183,108 V138 M-85,108 V138", c.dark),
  },
  bed: {
    view: [-134, 98, 70],
    draw: (c, p) =>
      shadow(p, -134, 66) +
      box(-197, 44, 19, 110, 9.5, p.felt.wood) +
      box(-91, 86, 19, 68, 9.5, p.felt.wood) +
      box(-184, 122, 100, 18, 4, mix(p.felt.wood, p.felt.night, 0.3)) +
      box(-182, 96, 98, 32, 9, p.felt.cream) +
      box(-181, 79, 40, 25, 11, p.felt.white) +
      shape(
        "M-148,100 Q-148,88 -138,88 H-102 Q-92,88 -92,100 V136 q-7,7 -14,0 q-7,-7 -14,0 q-7,7 -14,0 q-7,-7 -14,0 Z",
        c.main,
      ) +
      box(-151, 88, 16, 53, 8, c.light) +
      disc(-122, 104, 4.4, c.light) +
      disc(-104, 116, 4.4, c.light) +
      disc(-120, 127, 4.4, c.light) +
      disc(-103, 98, 3.2, c.light),
  },
  loom: {
    view: [-134, 60, 100],
    draw: (c, p) => {
      const wood = p.felt.wood;
      const deep = mix(wood, p.felt.night, 0.3);
      const thread = p.mode === "dark" ? p.felt.cream : p.felt.taupe;
      let warp = "";
      for (let x = -172; x < -95; x += 7.6) warp += `M${pts(x, -8)} V122 `;
      let zigzag = "M-176,90";
      for (let i = 0; i < 12; i++) zigzag += ` l7,${i % 2 ? 7 : -7}`;
      return (
        shadow(p, -134, 64) +
        box(-197, 142, 30, 12, 6, deep) +
        box(-101, 142, 30, 12, 6, deep) +
        box(-178, -14, 88, 11, 5.5, p.felt.cream) +
        stroke(warp.trim(), thread, 1.7) +
        box(-176, 56, 84, 68, 2, c.main) +
        box(-176, 66, 84, 7, 0, c.light) +
        stroke(zigzag, c.dark, 2.6) +
        box(-176, 102, 84, 7, 0, c.light) +
        stitch("M-170,78 H-98", p.felt.cream, 3, "0.1 8") +
        box(-181, 118, 94, 14, 7, c.dark) +
        stroke("M-142,148 q9,5 17,0 t15,1", c.light, 2.4) +
        yarn(-151, 143, 10, c.light, c.main) +
        box(-184, 16, 100, 7, 3.5, deep) +
        oval(-152, 53, 16, 4.6, p.felt.oat) +
        oval(-152, 53, 8, 2.6, c.light) +
        box(-189, -28, 13, 180, 6, wood) +
        box(-92, -28, 13, 180, 6, wood) +
        box(-195, -34, 122, 14, 7, wood)
      );
    },
  },
  stove: {
    view: [-134, 90, 72],
    draw: (c, p) =>
      shadow(p, -134, 60) +
      box(-178, 142, 12, 12, 4, p.felt.night) +
      box(-102, 142, 12, 12, 4, p.felt.night) +
      stroke("M-163,42 C-160,22 -140,22 -137,42", p.felt.night, 3.4) +
      stroke("M-134,50 L-122,38", p.felt.red, 6) +
      shape("M-170,58 C-170,32 -130,32 -130,58 Z", p.felt.red) +
      disc(-150, 37, 3.6, p.felt.night) +
      box(-186, 62, 104, 86, 16, c.main) +
      box(-192, 56, 116, 12, 6, p.felt.night) +
      disc(-168, 81, 4.6, p.felt.cream) +
      disc(-151, 81, 4.6, p.felt.cream) +
      disc(-134, 81, 4.6, p.felt.cream) +
      box(-174, 94, 80, 44, 10, c.dark) +
      box(-164, 106, 60, 24, 8, p.felt.night) +
      shape(
        "M-134,127 c-11,0 -11,-11 -4,-16 c1,5 4,4 4,-1 c9,5 9,17 0,17 Z",
        p.felt.gold,
      ) +
      box(-158, 98, 48, 4.4, 2.2, p.felt.steel),
  },
  tub: {
    view: [-134, 104, 70],
    draw: (c, p) => {
      const foam = mix(p.felt.glass, p.felt.white, 0.55);
      return (
        shadow(p, -134, 62) +
        box(-176, 138, 14, 16, 6, p.felt.gold) +
        box(-106, 138, 14, 16, 6, p.felt.gold) +
        stroke("M-184,98 V74 Q-184,65 -175,65 H-170 V71", p.felt.steel, 5.5) +
        disc(-166, 91, 10, foam) +
        disc(-148, 87, 12, foam) +
        disc(-128, 89, 11, foam) +
        disc(-112, 92, 8, foam) +
        disc(-142, 64, 5.5, p.felt.glass) +
        disc(-124, 70, 3.6, p.felt.glass) +
        disc(-154, 54, 3.2, p.felt.glass) +
        oval(-98, 87, 13, 10, p.felt.gold) +
        disc(-91, 74, 8, p.felt.gold) +
        shape("M-84.5,72 l9,3 l-9,3.4 Z", p.dyes.orange.main) +
        disc(-90, 72.5, 1.7, p.eye) +
        shape(
          "M-190,98 H-78 C-78,128 -90,146 -108,146 H-160 C-178,146 -190,128 -190,98 Z",
          c.main,
        ) +
        shape(
          "M-187,114 C-181,138 -170,146 -160,146 H-108 C-98,146 -87,138 -81,114 C-89,131 -99,137 -110,137 H-158 C-169,137 -179,131 -187,114 Z",
          c.dark,
        ) +
        box(-197, 92, 126, 12, 6, c.light) +
        stitch("M-180,111 H-88", c.dark)
      );
    },
  },
  bookshelf: {
    view: [-134, 60, 100],
    draw: (c, p) => {
      const rand = seeded(5);
      const inks = [
        p.dyes.coral.main,
        p.dyes.teal.main,
        p.felt.gold,
        p.felt.cream,
      ];
      const rows = ["", "", "", ""];
      [10, 54, 98, 142].forEach((floor, shelf) => {
        const end = [-92, -122, -92, -112][shelf];
        for (let x = -177, i = shelf; x < end - 9; i++) {
          const wide = 8 + Math.round(rand() * 4);
          const tall = 21 + Math.round(rand() * 10);
          rows[i % 4] += `M${x},${floor}v${-tall}h${wide}v${tall}Z`;
          x += wide + 1;
        }
      });
      return (
        shadow(p, -134, 60) +
        box(-188, -32, 108, 186, 8, c.main) +
        box(-180, -24, 92, 166, 3, c.dark) +
        rows.map((d, i) => soft(d, inks[i], 1.6)).join("") +
        pom(-106, 43, 12, p.dyes.pink.main) +
        box(-109, 113, 9, 29, 1.5, inks[0], 14) +
        box(-180, 10, 92, 6, 0, c.main) +
        box(-180, 54, 92, 6, 0, c.main) +
        box(-180, 98, 92, 6, 0, c.main)
      );
    },
  },
  teaTable: {
    view: [-134, 106, 66],
    draw: (c, p) =>
      shadow(p, -134, 40) +
      box(-140, 114, 12, 34, 0, p.felt.wood) +
      box(-158, 144, 48, 9, 4.5, p.felt.wood) +
      shape(`M-188,98 H-80 V118 ${"q-6.75,9 -13.5,0 ".repeat(8)}Z`, c.main) +
      oval(-134, 98, 54, 7, c.light) +
      stitch("M-182,112 H-86", c.dark, 2, "4 5") +
      stroke("M-135,84 Q-126,83 -124,72", p.felt.white, 5) +
      stroke("M-166,78 C-178,76 -178,92 -166,90", p.felt.white, 3.6) +
      oval(-150, 84, 17, 13, p.felt.white) +
      disc(-150, 85, 4.5, c.main) +
      oval(-150, 72, 10, 3.2, c.dark) +
      disc(-150, 68, 3, c.dark) +
      oval(-112, 96, 13, 2.8, p.felt.white) +
      stroke("M-104,86 q6,3 0,7", p.felt.white, 2.6) +
      box(-120, 82, 16, 13, 5, p.felt.white) +
      box(-120, 85, 16, 3, 0, c.main),
  },
  toyChest: {
    view: [-134, 102, 68],
    draw: (c, p) =>
      shadow(p, -134, 62) +
      soft("M-186,104 L-182,56 H-86 L-82,104 Z", c.main, 8) +
      soft("M-178,104 L-175,64 H-93 L-90,104 Z", c.dark, 4) +
      disc(-160, 90, 18, p.felt.red) +
      star(-161, 87, 8, p.felt.white, -10) +
      box(-138, 74, 26, 26, 5, p.felt.gold, 12) +
      disc(-125, 87, 5, p.felt.white) +
      box(-112, 82, 24, 24, 5, p.felt.leaf, -10) +
      box(-192, 102, 116, 50, 10, c.main) +
      box(-192, 102, 116, 13, 6.5, c.light) +
      box(-174, 102, 10, 50, 0, c.dark) +
      box(-104, 102, 10, 50, 0, c.dark) +
      box(-141, 108, 14, 16, 4, p.felt.gold),
  },
  wardrobe: {
    view: [-134, 60, 100],
    draw: (c, p) =>
      shadow(p, -134, 56) +
      group(
        "rotate(2.5 -134 152)",
        box(-178, 140, 12, 13, 4, c.dark) +
          box(-102, 140, 12, 10, 4, c.dark) +
          box(-182, -20, 96, 166, 8, c.dark) +
          box(-176, -10, 84, 148, 4, p.felt.night) +
          box(-176, -10, 40, 148, 4, c.main) +
          stitch(
            "M-168,0 H-144 V54 H-168 Z M-168,70 H-144 V128 H-168 Z",
            c.dark,
            2,
          ) +
          soft("M-92,-10 L-114,-16 V146 L-92,138 Z", c.light, 4) +
          disc(-142, 62, 3.4, p.felt.gold) +
          disc(-109, 64, 3.4, p.felt.gold) +
          disc(-130.4, 40, 4.5, p.glint) +
          disc(-119.8, 40, 4.5, p.glint) +
          disc(-129.2, 40.5, 2.3, p.eye) +
          disc(-118.6, 40.5, 2.3, p.eye) +
          box(-190, -32, 108, 16, 8, c.main, -3),
      ),
  },
  goal: {
    view: [-134, 106, 70],
    draw: (c, p) => {
      let net = "";
      for (let x = -176; x <= -92; x += 14) net += `M${x},72 V150 `;
      for (let y = 86; y <= 142; y += 14) net += `M-190,${y} H-78 `;
      return (
        shadow(p, -134, 64) +
        stroke(net.trim(), c.dark, 1.6) +
        stroke("M-190,150 V70 H-78 V150", c.main, 9) +
        soccerBall(p, -108, 139, 13)
      );
    },
  },
  deckChair: {
    view: [-132, 96, 68],
    draw: (c, p) => {
      /** A place along the sling, and the step from its middle to its edge. */
      const along = (/** @type {number} */ t) => {
        const u = 1 - t;
        const x = u * u * -178 + 2 * u * t * -136 + t * t * -80;
        const y = u * u * 42 + 2 * u * t * 112 + t * t * 98;
        const dx = u * 42 + t * 56;
        const dy = u * 70 + t * -14;
        const long = Math.hypot(dx, dy);
        return [x, y, (-dy / long) * 6, (dx / long) * 6];
      };
      let stripes = "";
      for (let i = 1; i < 9; i += 2) {
        const [ax, ay, anx, any] = along(i / 9);
        const [bx, by, bnx, bny] = along((i + 1) / 9);
        stripes += `M${pts(ax + anx, ay + any)} L${pts(bx + bnx, by + bny)} L${pts(bx - bnx, by - bny)} L${pts(ax - anx, ay - any)} Z`;
      }
      return (
        shadow(p, -134, 60) +
        stroke(
          "M-180,38 L-98,152 M-184,152 L-80,100 M-160,66 L-170,145",
          p.felt.wood,
          6.5,
        ) +
        stroke("M-178,42 Q-136,112 -80,98", c.main, 12) +
        shape(stripes, p.felt.cream) +
        disc(-179, 40, 5, p.felt.wood) +
        disc(-80, 99, 5, p.felt.wood)
      );
    },
  },
};

/**
 * The smaller pieces, each standing in the right corner of the floor.
 *
 * @type {Record<string, Drawing>}
 */
const CORNER = {
  floorLamp: {
    view: [148, 82, 78],
    draw: (c, p) =>
      shadow(p, 148, 28) +
      box(145.5, 50, 5, 98, 2.5, p.felt.steel) +
      box(128, 143, 40, 10, 5, p.felt.steel) +
      oval(148, 59, 10, 6, p.felt.cream) +
      stroke("M163,56 V74", p.felt.gold, 1.6) +
      disc(163, 76, 2.8, p.felt.gold) +
      soft("M133,12 H163 L176,56 H120 Z", c.main, 6) +
      shape("M121.5,50 H174.5 L176,56 H120 Z", c.light) +
      stitch("M127,42 H169", c.dark, 2),
  },
  plant: {
    view: [148, 88, 70],
    draw: (c, p) =>
      shadow(p, 148, 30) +
      leaf(148, 114, 58, 15, -52, c.dark) +
      leaf(148, 114, 58, 15, 52, c.dark) +
      leaf(148, 114, 86, 17, 0, c.dark) +
      leaf(148, 114, 74, 16, -26, c.main) +
      leaf(148, 114, 74, 16, 26, c.main) +
      leaf(148, 114, 42, 12, -74, c.light) +
      leaf(148, 114, 42, 12, 74, c.light) +
      pot(p, 148),
  },
  yarnBasket: {
    view: [148, 112, 52],
    draw: (c, p) =>
      shadow(p, 148, 40) +
      yarn(132, 97, 16, c.main, c.dark) +
      yarn(165, 98, 15, p.felt.cream, p.felt.taupe) +
      yarn(149, 84, 15, c.light, c.main) +
      soft("M114,112 H182 L175,150 H121 Z", p.felt.straw, 5) +
      stitch("M119,124 H177 M121,137 H175", p.felt.taupe, 2.2, "6 5") +
      box(109, 105, 78, 12, 6, p.felt.taupe) +
      stroke("M122,100 C108,104 106,126 110,138 S118,154 104,150", c.main, 2.6),
  },
  vase: {
    view: [148, 90, 68],
    draw: (c, p) =>
      shadow(p, 148, 28) +
      stroke("M148,94 V50 M146,94 L126,64 M150,94 L171,66", p.felt.leaf, 3.4) +
      flower(148, 42, 15, p.felt.red, p.felt.gold) +
      flower(123, 58, 12, p.felt.white, p.felt.gold) +
      flower(174, 60, 12, p.felt.gold, p.felt.white) +
      shape(
        "M139,96 C139,106 124,112 124,130 C124,146 134,152 148,152 C162,152 172,146 172,130 C172,112 157,106 157,96 Z",
        c.main,
      ) +
      box(134, 89, 28, 9, 4.5, c.light) +
      stitch("M127,126 Q148,134 169,126", c.light, 2.4),
  },
  cactus: {
    view: [148, 92, 68],
    draw: (c, p) =>
      shadow(p, 148, 30) +
      stroke("M140,92 H123 V70 M156,100 H175 V64", c.main, 13) +
      box(135, 38, 26, 80, 13, c.main) +
      stitch("M148,50 V106 M123,74 V84 M175,68 V90", c.dark, 2.2, "2 7") +
      flower(150, 37, 8, p.dyes.pink.main, p.felt.gold, 5) +
      pot(p, 148),
  },
  telescope: {
    view: [148, 85, 76],
    draw: (c, p) =>
      shadow(p, 148, 34) +
      stroke(
        "M148,72 L120,151 M148,72 L176,151 M148,72 V151",
        p.felt.wood,
        5.5,
      ) +
      group(
        "rotate(48 148 62)",
        box(182, 56, 14, 12, 4, p.felt.night) +
          box(100, 51, 86, 22, 8, c.main) +
          box(94, 47, 26, 30, 8, c.dark) +
          box(156, 51, 9, 22, 0, c.light),
      ) +
      disc(148, 68, 8, p.felt.gold),
  },
  jackLantern: {
    view: [148, 116, 54],
    draw: (c, p) =>
      shadow(p, 148, 44) +
      stroke("M148,98 C147,90 150,84 157,82", p.felt.leaf, 7) +
      oval(148, 124, 46, 30, c.dark) +
      oval(148, 124, 33, 30, c.main) +
      oval(148, 124, 15, 30, mix(c.main, c.light, 0.3)) +
      soft(
        "M128,119 l8,-12 l8,12 Z M152,119 l8,-12 l8,12 Z M145,127 l3,-5 l3,5 Z M123,130 L132,133 L138,129 L146,135 L152,130 L160,135 L166,130 L173,130 Q148,154 123,130 Z",
        p.felt.night,
        2.4,
      ),
  },
  ballBin: {
    view: [148, 104, 56],
    draw: (c, p) =>
      shadow(p, 148, 40) +
      disc(148, 74, 12, p.dyes.lime.main) +
      stroke("M138,69 Q148,78 158,70", p.felt.white, 2) +
      disc(131, 92, 17, p.dyes.orange.main) +
      stroke(
        "M131,75 V104 M115,88 Q131,98 147,88",
        mix(p.dyes.orange.main, p.felt.night, 0.6),
        1.8,
      ) +
      soccerBall(p, 165, 92, 15) +
      soft("M114,106 H182 L176,150 H120 Z", c.main, 6) +
      box(110, 100, 76, 13, 6.5, c.dark) +
      star(148, 131, 11, c.light),
  },
  rockingHorse: {
    view: [148, 104, 56],
    draw: (c, p) =>
      shadow(p, 148, 42) +
      stroke("M108,136 Q148,166 188,136", p.felt.red, 7) +
      stroke("M176,98 C190,98 190,114 186,124", p.felt.cream, 6) +
      stroke("M134,112 L128,142 M166,112 L172,142", c.dark, 9) +
      stroke("M131,66 L143,93", p.felt.cream, 9) +
      oval(150, 106, 27, 16, c.main) +
      stroke("M134,102 L125,81", c.main, 17) +
      soft("M122,69 l3,-12 l7,10 Z", c.main, 3) +
      oval(116, 79, 15, 10, c.main, -28) +
      oval(106.5, 84, 6, 7.5, c.dark, -28) +
      box(141, 88, 24, 12, 6, p.felt.red) +
      disc(117, 75, 2.3, p.eye),
  },
};

/**
 * How each thing on a room's floor is drawn, by its id in the catalog.
 *
 * @type {Record<string, Drawing>}
 */
export const DRAWINGS = { ...RUGS, ...FURNITURE, ...CORNER };
