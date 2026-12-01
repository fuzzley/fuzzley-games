/**
 * The drawing kit every picture in this design is made with: numbers, colors
 * and the few SVG shapes a felt world needs. Nothing here knows the fuzzball.
 */

/**
 * Rounds a number to one decimal place, as it is written into a path.
 *
 * @param {number} n
 * @returns {number}
 */
export function r1(n) {
  return Math.round(n * 10) / 10;
}

/**
 * Returns a seeded source of numbers from 0 up to 1, so a drawing comes out
 * the same every time.
 *
 * @param {number} seed
 * @returns {() => number}
 */
export function seeded(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

/**
 * Reads a `#rrggbb` color as its three channels.
 *
 * @param {string} hex
 * @returns {[number, number, number]}
 */
function channels(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Mixes two `#rrggbb` colors, `share` of the way from the first to the second.
 *
 * @param {string} from
 * @param {string} to
 * @param {number} share
 * @returns {string}
 */
export function mix(from, to, share) {
  const a = channels(from);
  const b = channels(to);
  const out = a.map((v, i) => Math.round(v + (b[i] - v) * share));
  return "#" + out.map((v) => v.toString(16).padStart(2, "0")).join("");
}

/**
 * Returns the point a distance from the middle at an angle, the angle in
 * degrees clockwise from straight up.
 *
 * @param {number} radius
 * @param {number} degrees
 * @returns {[number, number]}
 */
export function polar(radius, degrees) {
  const a = (degrees * Math.PI) / 180;
  return [radius * Math.sin(a), -radius * Math.cos(a)];
}

/**
 * Writes points as the numbers of a path, each rounded.
 *
 * @param {...number} numbers
 * @returns {string}
 */
export function pts(...numbers) {
  return numbers.map(r1).join(" ");
}

/**
 * Draws a filled shape.
 *
 * @param {string} d
 * @param {string} fill
 * @param {string} [more] Further attributes, written as they are.
 * @returns {string}
 */
export function shape(d, fill, more = "") {
  return `<path d="${d}" fill="${fill}"${more ? " " + more : ""}/>`;
}

/**
 * Draws a line with round ends and round corners, the way fur and yarn are
 * drawn.
 *
 * @param {string} d
 * @param {string} stroke
 * @param {number} width
 * @param {string} [more]
 * @returns {string}
 */
export function stroke(d, stroke, width, more = "") {
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${r1(width)}" stroke-linecap="round" stroke-linejoin="round"${more ? " " + more : ""}/>`;
}

/**
 * Draws a row of stitches along a path, the mark of something sewn from felt.
 *
 * @param {string} d
 * @param {string} color
 * @param {number} [width]
 * @param {string} [dash]
 * @returns {string}
 */
export function stitch(d, color, width = 2.2, dash = "5 6") {
  return stroke(d, color, width, `stroke-dasharray="${dash}"`);
}

/**
 * Draws a disc.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {string} fill
 * @param {string} [more]
 * @returns {string}
 */
export function disc(cx, cy, radius, fill, more = "") {
  return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(radius)}" fill="${fill}"${more ? " " + more : ""}/>`;
}

/**
 * Draws an oval, turned about its middle.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @param {string} fill
 * @param {number} [turn] Degrees clockwise.
 * @param {string} [more]
 * @returns {string}
 */
export function oval(cx, cy, rx, ry, fill, turn = 0, more = "") {
  const t = turn ? ` transform="rotate(${r1(turn)} ${r1(cx)} ${r1(cy)})"` : "";
  return `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${fill}"${t}${more ? " " + more : ""}/>`;
}

/**
 * Draws a rectangle with round corners, turned about its middle.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {number} corner
 * @param {string} fill
 * @param {number} [turn] Degrees clockwise.
 * @param {string} [more]
 * @returns {string}
 */
export function box(x, y, width, height, corner, fill, turn = 0, more = "") {
  const t = turn
    ? ` transform="rotate(${r1(turn)} ${r1(x + width / 2)} ${r1(y + height / 2)})"`
    : "";
  return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(width)}" height="${r1(height)}" rx="${r1(corner)}" fill="${fill}"${t}${more ? " " + more : ""}/>`;
}

/**
 * Wraps drawings in a group, moved, turned or scaled together.
 *
 * @param {string} transform
 * @param {string} inner
 * @param {string} [more]
 * @returns {string}
 */
export function group(transform, inner, more = "") {
  return `<g${transform ? ` transform="${transform}"` : ""}${more ? " " + more : ""}>${inner}</g>`;
}

/**
 * Returns the path of a star.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {number} [turn] Degrees clockwise.
 * @param {number} [points]
 * @param {number} [inner] The inner corners' share of the radius.
 * @returns {string}
 */
export function starPath(cx, cy, radius, turn = 0, points = 5, inner = 0.48) {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const [x, y] = polar(
      i % 2 ? radius * inner : radius,
      turn + (i * 180) / points,
    );
    out.push(`${i ? "L" : "M"}${pts(cx + x, cy + y)}`);
  }
  return out.join(" ") + " Z";
}

/**
 * Draws a star with soft corners.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {string} fill
 * @param {number} [turn]
 * @returns {string}
 */
export function star(cx, cy, radius, fill, turn = 0) {
  const d = starPath(cx, cy, radius * 0.86, turn);
  return shape(
    d,
    fill,
    `stroke="${fill}" stroke-width="${r1(radius * 0.28)}" stroke-linejoin="round"`,
  );
}

/**
 * Draws a pom-pom: a disc with a scalloped edge, a fuzzball's small cousin.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {string} fill
 * @param {number} [bumps]
 * @returns {string}
 */
export function pom(cx, cy, radius, fill, bumps = 9) {
  let d = "";
  for (let i = 0; i < bumps; i++) {
    const [x, y] = polar(radius * 0.74, (i * 360) / bumps + 12);
    d += `M${pts(cx + x, cy + y)} l0.01 0 `;
  }
  return (
    disc(cx, cy, radius * 0.8, fill) + stroke(d.trim(), fill, radius * 0.62)
  );
}

/**
 * Draws a sewn-on button with two holes.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {string} fill
 * @param {string} holes
 * @returns {string}
 */
export function button(cx, cy, radius, fill, holes) {
  return (
    disc(cx, cy, radius, fill) +
    disc(cx - radius * 0.3, cy, radius * 0.16, holes) +
    disc(cx + radius * 0.3, cy, radius * 0.16, holes)
  );
}

/**
 * Draws a flower: round petals about a middle.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {string} petal
 * @param {string} middle
 * @param {number} [petals]
 * @param {number} [turn]
 * @returns {string}
 */
export function flower(cx, cy, radius, petal, middle, petals = 6, turn = 0) {
  let d = "";
  for (let i = 0; i < petals; i++) {
    const [x, y] = polar(radius * 0.56, turn + (i * 360) / petals);
    d += `M${pts(cx + x, cy + y)} l0.01 0 `;
  }
  return (
    stroke(d.trim(), petal, radius * 0.78) + disc(cx, cy, radius * 0.34, middle)
  );
}

/**
 * Draws a bow: two loops, a knot and two tails.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} width
 * @param {string} fill
 * @param {string} dark
 * @param {boolean} [tails]
 * @returns {string}
 */
export function bow(cx, cy, width, fill, dark, tails = false) {
  const w = width / 2;
  const h = width * 0.3;
  const loop = (/** @type {number} */ s) =>
    `M${pts(cx, cy)} C${pts(cx + s * w * 0.5, cy - h * 1.5, cx + s * w, cy - h * 1.1, cx + s * w, cy)} C${pts(cx + s * w, cy + h * 1.1, cx + s * w * 0.5, cy + h * 1.5, cx, cy)} Z`;
  const tail = (/** @type {number} */ s) =>
    `M${pts(cx, cy)} L${pts(cx + s * w * 0.62, cy + h * 2.3)} L${pts(cx + s * w * 0.2, cy + h * 2)} Z`;
  return (
    (tails
      ? shape(
          tail(-1) + " " + tail(1),
          dark,
          `stroke="${dark}" stroke-width="${r1(width * 0.05)}" stroke-linejoin="round"`,
        )
      : "") +
    shape(
      loop(-1) + " " + loop(1),
      fill,
      `stroke="${fill}" stroke-width="${r1(width * 0.05)}" stroke-linejoin="round"`,
    ) +
    box(cx - w * 0.2, cy - h * 0.62, w * 0.4, h * 1.24, w * 0.14, dark)
  );
}

/**
 * Wraps drawings as a whole SVG file.
 *
 * @param {number} width
 * @param {number} height
 * @param {string} inner
 * @param {string} [viewBox]
 * @returns {string}
 */
export function svg(width, height, inner, viewBox) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox ?? `0 0 ${width} ${height}`}">${inner}</svg>`;
}

/**
 * Draws text in the sheets' own face.
 *
 * @param {number} x
 * @param {number} y
 * @param {string} words
 * @param {number} size
 * @param {string} fill
 * @param {{weight?: number, anchor?: "start" | "middle" | "end", more?: string}} [options]
 * @returns {string}
 */
export function text(x, y, words, size, fill, options = {}) {
  const { weight = 500, anchor = "start", more = "" } = options;
  const safe = words
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return `<text x="${r1(x)}" y="${r1(y)}" font-family="Inter, 'DejaVu Sans', sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${more ? " " + more : ""}>${safe}</text>`;
}

/**
 * Returns how light a `#rrggbb` color is, from 0 to 1, as WCAG reckons it.
 *
 * @param {string} color
 * @returns {number}
 */
export function luminance(color) {
  const [r, g, b] = channels(color).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Returns the WCAG contrast of two `#rrggbb` colors, from 1 to 21.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** How light a color must be, as WCAG reckons it, to count as pale. */
export const PALE = 0.5;

/** The contrast a fuzzball's fur must reach against what is behind it. */
export const FUR_STANDS_OUT = 3;

/**
 * Returns how far a surface must be mixed toward a deeper color for the pale
 * things standing on it to show: 0 where they already do, or where none of
 * them is pale.
 *
 * A mid-tone is left alone however faint it is on the surface: it is no paler
 * than the surface by enough for a deeper tone to help.
 *
 * @param {(share: number) => string} surface The surface's color, a share
 *   of the way deeper.
 * @param {string[]} fronts The colors standing on it.
 * @param {number} ratio The contrast each pale one must reach.
 * @returns {number}
 */
export function deeperFor(surface, fronts, ratio) {
  const pale = fronts.filter(
    (front) => luminance(front) > Math.max(PALE, luminance(surface(0))),
  );
  let share = 0;
  while (
    share < 0.9 &&
    pale.some((front) => contrast(front, surface(share)) < ratio)
  ) {
    share += 0.05;
  }
  return share;
}
