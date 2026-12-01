/**
 * The screen's decoration: panels drawn as felt patches sewn onto cloth, with
 * a running stitch, a scalloped trim and a padded edge, at 3 strengths.
 */

import { box, contrast, disc, mix, pts, r1, shape } from "../../art/kit.mjs";

/** @import { Dye, Palette } from "../../art/palette.mjs" */

/** How strongly the screen is decorated, plainest first. */
export const TRIMS = /** @type {const} */ (["plain", "stitched", "fancy"]);

/**
 * @typedef {(typeof TRIMS)[number]} Trim
 */

/** What a player reads for each strength. */
export const TRIM_NAMES = { plain: "none", stitched: "some", fancy: "more" };

/**
 * @typedef {object} Thread The colors a patch is sewn in.
 * @property {string} stitch The running stitch inside its edge.
 * @property {string} felt The scalloped trim that hangs under it.
 * @property {string} tint The soft wave along the foot of its background.
 */

/** The contrast a panel's dimmer text keeps on the wave along its foot. */
const READS = 4.5;

/** How far inside a patch's edge its stitch runs. */
const INSET = 4.5;

/** How far a patch's trim hangs below it. */
export const DROP = 4.5;

/**
 * Returns the colors a patch is sewn in, from a dye: softened toward the
 * panel, a shade deeper where the dye would not show on it, and its wave
 * never so strong that the panel's dimmer text is hard to read on it.
 *
 * @param {Palette} p
 * @param {Dye} dye
 * @returns {Thread}
 */
export function threadOf(p, dye) {
  const shows = (/** @type {string} */ color, /** @type {string} */ on) =>
    contrast(color, on) >= 1.5;
  const soft = mix(dye.main, p.panel, 0.42);
  const deep = mix(dye.dark, p.panel, 0.2);
  const felt = shows(dye.main, p.page)
    ? dye.main
    : shows(dye.dark, p.page)
      ? dye.dark
      : p.dim;
  let share = p.mode === "dark" ? 0.16 : 0.13;
  while (share > 0.02 && contrast(p.dim, mix(p.panel, felt, share)) < READS) {
    share -= 0.02;
  }
  return {
    stitch: shows(soft, p.panel) ? soft : shows(deep, p.panel) ? deep : p.dim,
    felt: mix(felt, p.page, 0.12),
    tint: mix(p.panel, felt, share),
  };
}

/**
 * Returns the color of the padded edge under a raised thing of a color.
 *
 * @param {Palette} p
 * @param {string} fill
 * @returns {string}
 */
export function lipOf(p, fill) {
  if (fill === p.accent) return mix(fill, "#000000", 0.3);
  return p.mode === "dark" ? p.edge : mix(p.edge, p.dim, 0.3);
}

/**
 * Draws the padded edge under a rounded box, to go behind it.
 *
 * @param {Palette} p
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} corner
 * @param {string} fill The color of the box it lies under.
 * @param {number} [deep] How far it shows below the box.
 * @returns {string}
 */
export function lip(p, x, y, w, h, corner, fill, deep = 3) {
  return box(x, y + deep, w, h, corner, lipOf(p, fill));
}

/**
 * Draws a running stitch round the inside of a rounded box.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} corner
 * @param {string} color
 * @param {number} [inset]
 * @param {string} [more] Further attributes, such as an opacity.
 * @returns {string}
 */
export function stitchRing(
  x,
  y,
  w,
  h,
  corner,
  color,
  inset = INSET,
  more = "",
) {
  return box(
    x + inset,
    y + inset,
    w - inset * 2,
    h - inset * 2,
    Math.max(2, corner - inset),
    "none",
    0,
    `stroke="${color}" stroke-width="1.6" stroke-dasharray="5 5.5" stroke-linecap="round"${more ? " " + more : ""}`,
  );
}

/**
 * Returns the path of a row of scallops hanging from a line.
 *
 * @param {number} x Where the row begins.
 * @param {number} y The line it hangs from.
 * @param {number} w How long the row is.
 * @param {number} drop How far each scallop hangs, or rises where negative.
 * @param {number} about How wide a scallop is, about.
 * @returns {string}
 */
function scallops(x, y, w, drop, about) {
  const count = Math.max(1, Math.round(w / about));
  const wide = w / count;
  let d = `M${pts(x, y)}`;
  for (let i = 0; i < count; i++) {
    d += ` a${pts(wide / 2, Math.abs(drop))} 0 0 ${drop > 0 ? 0 : 1} ${r1(wide)} 0`;
  }
  return `${d} Z`;
}

/**
 * Draws the cloth everything is sewn onto: the page's color, with a faint
 * weave of small crosses where the screen is decorated. It also defines the
 * dotted print a fancy patch is filled with.
 *
 * @param {Palette} p
 * @param {number} w
 * @param {number} h
 * @param {Trim} trim
 * @returns {string}
 */
export function cloth(p, w, h, trim) {
  const page = box(0, 0, w, h, 0, p.page);
  if (trim === "plain") return page;
  const ink = mix(p.page, p.text, p.mode === "dark" ? 0.04 : 0.045);
  const dot = mix(p.panel, p.text, p.mode === "dark" ? 0.07 : 0.06);
  const cross = (/** @type {number} */ x, /** @type {number} */ y) =>
    `M${x - 2} ${y - 2}l4 4M${x + 2} ${y - 2}l-4 4`;
  return (
    page +
    `<defs><pattern id="fz-cloth" width="30" height="30" patternUnits="userSpaceOnUse">` +
    `<path d="${cross(7.5, 7.5)}${cross(22.5, 22.5)}" stroke="${ink}" stroke-width="1.2" stroke-linecap="round" fill="none"/>` +
    `</pattern><pattern id="fz-dots" width="22" height="28" patternUnits="userSpaceOnUse">` +
    disc(5.5, 7, 1.7, dot) +
    disc(16.5, 21, 1.7, dot) +
    `</pattern></defs>` +
    box(0, 0, w, h, 0, "url(#fz-cloth)")
  );
}

/**
 * Draws a panel: a plain box with a hairline, or a felt patch with a trim of
 * colored felt hanging under it, a soft wave along its foot and a running
 * stitch inside its edge.
 *
 * @param {Palette} p
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} corner
 * @param {Trim} trim
 * @param {Thread} thread
 * @param {string} id A name no other patch on the screen has, for its clip.
 * @returns {string}
 */
export function patch(p, x, y, w, h, corner, trim, thread, id) {
  const body = box(
    x,
    y,
    w,
    h,
    corner,
    p.panel,
    0,
    `stroke="${p.edge}" stroke-width="1"`,
  );
  if (trim === "plain") return body;
  const lace = shape(
    scallops(x + corner * 0.55, y + h - 1.5, w - corner * 1.1, DROP + 1.5, 15),
    thread.felt,
  );
  const clip = `fz-patch-${id}`;
  const wave =
    `<clipPath id="${clip}"><rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${corner}"/></clipPath>` +
    `<g clip-path="url(#${clip})">` +
    shape(scallops(x - 14, y + h + 2, w + 28, -30, 96), thread.tint) +
    (trim === "fancy" ? box(x, y, w, h, 0, "url(#fz-dots)") : "") +
    `</g>`;
  return lace + body + wave + stitchRing(x, y, w, h, corner, thread.stitch);
}
