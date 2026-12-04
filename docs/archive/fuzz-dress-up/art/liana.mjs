/**
 * Liana, the fuzzball who keeps the house, drawn as a little girl of the
 * family: fur brushed into a fringe and two braids, three ribbons, lashes and
 * rosy cheeks.
 *
 * Her color and her cut are on no shelf, so no player's fuzzball can look like
 * her.
 */

import { EYES, body, eyes, furOf } from "./doll.mjs";
import {
  bow,
  group,
  mix,
  oval,
  polar,
  pts,
  r1,
  shape,
  stroke,
} from "./kit.mjs";
import { dyeOf } from "./palette.mjs";

/** @import { Face } from "./doll.mjs" */
/** @import { Dye, Palette } from "./palette.mjs" */

/**
 * @typedef {object} Gaze Where her eyes look, in units.
 * @property {number} [dx]
 * @property {number} [dy]
 */

/**
 * @typedef {object} LianaPose How Liana is drawn for one frame.
 * @property {Face} [face]
 * @property {Gaze} [gaze]
 * @property {number} [sway] Degrees her braids swing and her fur leans.
 * @property {number} [squash] Her height, as a share. Her width makes up for it.
 * @property {number} [lift] How far she is off the ground, in units.
 * @property {number} [tilt] Degrees she leans.
 */

/**
 * @typedef {object} Braid How each of her two braids is drawn.
 * @property {number} x How far from her middle it leaves her head.
 * @property {number} lean Degrees it leans out from straight down there.
 * @property {number} links How many lozenges it is braided from.
 * @property {number} step How far each lozenge lies beyond the last.
 * @property {number} width How wide a lozenge is.
 * @property {number} bow How wide the bow at its end is.
 */

/**
 * @typedef {object} Detail How boldly Liana is drawn.
 * @property {number} eyes Her eyes' size, against a customer's.
 * @property {boolean} fine Whether her lashes and her cheeks are drawn.
 * @property {number} bow How wide the bow on her head is.
 * @property {Braid} braid
 */

/** Who Liana is beside a customer: her name, and her size as a share of theirs. */
export const LIANA = { name: "Liana", scale: 0.8 };

/** Berry, the color of her fur and of no dye on the shelf, in a dark palette and in a light one. */
const BERRY = { dark: "#ea2066", light: "#c51648" };

/** The shelf dye her 3 ribbons take. */
const RIBBON = "teal";

/** The cut her fur starts from, before it is brushed and braided. */
const CUT = "round";

/** How far round from the top of her head the fur is brushed into hair, in degrees. */
const HAIR_SPAN = 76;

/** Her hair on her disc: over the top from ear to ear, then back along her fringe in 5 scallops. */
const HAIR =
  "M-97.8,-20.8 A100,100 0 0 1 97.8,-20.8 Q86,-10 58,-40 Q42,-26 20,-50 Q0,-27 -20,-50 Q-42,-26 -58,-40 Q-86,-10 -97.8,-20.8 Z";

/** How high on her head a braid leaves it. */
const EAR = -24;

/** How far below a customer's her eyes are set. */
const EYE_DROP = 12;

/**
 * Where the lashes of an eye that is not open lie, for the eye on the right
 * and mirrored for the other: each from one place to another, measured from
 * the eye's middle.
 *
 * @type {Record<"blink" | "happy" | "sleepy" | "cross", [number, number, number, number][]>}
 */
const SHUT_LASHES = {
  blink: [
    [6, 3, 10, 10],
    [11, 3, 18, 8],
  ],
  happy: [
    [7, -4, 11, -11],
    [11, 2, 18, -3],
  ],
  sleepy: [
    [12, 1, 20, -3],
    [11, 4, 19, 6],
  ],
  cross: [],
};

/**
 * How Liana is drawn whole.
 *
 * @type {Detail}
 */
const WHOLE = {
  eyes: 1.2,
  fine: true,
  bow: 66,
  braid: { x: 98, lean: 30, links: 14, step: 10, width: 17, bow: 40 },
};

/**
 * How Liana is drawn as a mark: without the details that turn to mush at 30
 * pixels, and with the bows and the braids that carry her made bolder.
 *
 * @type {Detail}
 */
const SMALL = {
  eyes: 1.5,
  fine: false,
  bow: 88,
  braid: { x: 106, lean: 22, links: 8, step: 17, width: 24, bow: 64 },
};

/** The height of the middle of what her mark draws, and half its width, in the doll's units. */
const MARK = { y: 1, half: 162 };

/**
 * Returns Liana's own fur dye in a palette.
 *
 * @param {Palette} palette
 * @returns {Dye}
 */
export function lianaDye(palette) {
  const main = BERRY[palette.mode];
  return {
    id: "berry",
    name: "Berry",
    main,
    dark: mix(
      main,
      palette.mode === "dark" ? palette.page : palette.text,
      0.26,
    ),
    light: mix(main, "#ffffff", 0.42),
  };
}

/**
 * Draws her hair: the fur over the top of her head in a deeper shade, and a
 * fringe in soft scallops across her brow.
 *
 * @param {Dye} dye
 * @param {number} sway
 * @returns {string}
 */
function hair(dye, sway) {
  const { tufts, radius } = furOf(CUT, 1);
  const top = tufts.filter(
    (tuft) => Math.abs(((tuft.a + 180) % 360) - 180) < HAIR_SPAN,
  );
  // These are the bumps body() draws there, leaned as it leans them, and 2
  // units wider so that none of the fur's own color shows round them.
  const bumps = top
    .map((tuft) => {
      const [x, y] = polar(radius + tuft.len, tuft.a + sway * 0.25);
      return `M${pts(x, y)} l0.01 0`;
    })
    .join(" ");
  const width = Math.max(...top.map((tuft) => tuft.w)) + 2;
  return stroke(bumps, dye.dark, width) + shape(HAIR, dye.dark);
}

/**
 * Draws her two braids from her ears to their ribbons: lozenges laid to one
 * side and the other, two dark and two light in turn, with a tuft below each
 * bow.
 *
 * @param {number} sway
 * @param {Dye} dye
 * @param {Dye} ribbon
 * @param {Braid} braid
 * @returns {string}
 */
function braids(sway, dye, ribbon, braid) {
  const { links, step, width } = braid;
  let dark = "";
  let light = "";
  let tufts = "";
  let bows = "";
  for (const side of [-1, 1]) {
    let x = side * braid.x;
    let y = EAR;
    let fall = 0;
    for (let i = 0; i < links; i++) {
      const along = i / links;
      // A braid leaves the head leaning out and hangs straight by its end,
      // and its end swings further than its top, as a rope's does.
      fall = side * braid.lean * (1 - along) ** 2 - sway * (0.7 + 0.6 * along);
      const [ux, uy] = polar(1, 180 - fall);
      const reach = (i % 2 ? 1 : -1) * side * width * 0.42;
      const lozenge =
        `M${pts(x + ux * step * 0.25 + uy * reach, y + uy * step * 0.25 - ux * reach)} ` +
        `L${pts(x + ux * step * 0.85, y + uy * step * 0.85)} `;
      if ((i >> 1) % 2) light += lozenge;
      else dark += lozenge;
      x += ux * step;
      y += uy * step;
    }
    for (const spread of [-26, 0, 26]) {
      const [dx, dy] = polar(width, 180 - fall + spread);
      tufts += `M${pts(x, y)} l${pts(dx, dy)} `;
    }
    bows += group(
      `translate(${pts(x, y)}) rotate(${r1(-fall)})`,
      bow(0, -2, braid.bow, ribbon.main, ribbon.dark),
    );
  }
  // The light lozenges go on last, so each dark one tucks under its neighbors.
  return (
    stroke(tufts.trim(), dye.main, width * 0.64) +
    stroke(dark.trim(), dye.dark, width) +
    stroke(light.trim(), dye.light, width) +
    bows
  );
}

/**
 * Returns the path of her lashes: 3 at the outer corner of an open eye, 2
 * where a closed or a smiling eye ends, and none on a cross one.
 *
 * @param {Face} face
 * @param {Gaze} gaze
 * @returns {string}
 */
function lashes(face, gaze) {
  let d = "";
  for (const side of [-1, 1]) {
    const cx = side * EYES.apart + (gaze.dx ?? 0);
    const cy = EYES.y + (gaze.dy ?? 0);
    // As eyes() draws them: a wink is one eye open and one smiling, and a
    // wide eye is 1.16 times an eye at rest.
    const kind = face === "wink" ? (side < 0 ? "rest" : "happy") : face;
    if (kind === "rest" || kind === "wide") {
      const rx = EYES.rx * (kind === "wide" ? 1.16 : 1);
      const ry = EYES.ry * (kind === "wide" ? 1.16 : 1);
      for (const at of [32, 59, 86]) {
        const [ux, uy] = polar(1, side * at);
        d += `M${pts(cx + ux * rx * 0.9, cy + uy * ry * 0.9)} L${pts(cx + ux * (rx + 5.5), cy + uy * (ry + 5))} `;
      }
    } else {
      for (const [x1, y1, x2, y2] of SHUT_LASHES[kind]) {
        d += `M${pts(cx + side * x1, cy + y1)} L${pts(cx + side * x2, cy + y2)} `;
      }
    }
  }
  return d.trim();
}

/**
 * Draws her face: the family's eyes, larger and lower as a child's are, with
 * her lashes.
 *
 * @param {Face} face
 * @param {Palette} palette
 * @param {Gaze} gaze
 * @param {Detail} detail
 * @returns {string}
 */
function faceOf(face, palette, gaze, detail) {
  const size = detail.eyes;
  const scaled = { dx: (gaze.dx ?? 0) / size, dy: (gaze.dy ?? 0) / size };
  const lash = detail.fine ? lashes(face, scaled) : "";
  return group(
    `translate(0 ${r1(EYES.y + EYE_DROP)}) scale(${size}) translate(0 ${-EYES.y})`,
    eyes(face, palette, scaled) + (lash ? stroke(lash, palette.eye, 3.3) : ""),
  );
}

/**
 * Draws Liana standing on the ground, her disc's middle at the origin.
 *
 * @param {Palette} palette
 * @param {LianaPose} pose
 * @param {Detail} detail
 * @returns {string}
 */
function figure(palette, pose, detail) {
  const dye = lianaDye(palette);
  const ribbon = dyeOf(palette, RIBBON);
  const sway = pose.sway ?? 0;
  const squash = pose.squash ?? 1;
  const stand = `translate(0 ${r1(100 - (pose.lift ?? 0))}) rotate(${r1(pose.tilt ?? 0)}) scale(${r1((1 / Math.sqrt(squash)) * 1000) / 1000} ${r1(squash * 1000) / 1000}) translate(0 -100)`;
  return group(
    stand,
    body({ cut: CUT, charge: 1, dye }, { sway }) +
      hair(dye, sway) +
      (detail.fine
        ? oval(-58, 34, 13.5, 9, dye.light) + oval(58, 34, 13.5, 9, dye.light)
        : "") +
      faceOf(pose.face ?? "rest", palette, pose.gaze ?? {}, detail) +
      braids(sway, dye, ribbon, detail.braid) +
      group(
        "translate(40 -104) rotate(16)",
        bow(0, 0, detail.bow, ribbon.main, ribbon.dark),
      ),
  );
}

/**
 * Draws Liana, centered on the origin in the doll's units.
 *
 * @param {Palette} palette
 * @param {LianaPose} [pose]
 * @returns {string}
 */
export function lianaSvg(palette, pose = {}) {
  return figure(palette, pose, WHOLE);
}

/**
 * Draws Liana small, for a bar or a card: her whole silhouette, braids and bow
 * included, inside a square of side 2 * half centered on (cx, cy).
 *
 * @param {Palette} palette
 * @param {number} cx
 * @param {number} cy
 * @param {number} half
 * @param {Face} [face]
 * @param {LianaPose} [pose] The rest of her pose: how her braids swing and
 *   she leans, squashes and lifts.
 * @returns {string}
 */
export function lianaMark(palette, cx, cy, half, face = "rest", pose = {}) {
  return group(
    `translate(${r1(cx)} ${r1(cy)}) scale(${r1((half / MARK.half) * 1000) / 1000}) translate(0 ${-MARK.y})`,
    figure(palette, { ...pose, face }, SMALL),
  );
}
