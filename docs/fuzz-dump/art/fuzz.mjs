/**
 * Every shape in the design as path data, in two palettes.
 *
 * A picture is a list of strokes and fills in a square 1 unit a side with its
 * middle at 0, 0. The sheets turn a list into SVG, and the playable page
 * draws the same list on a canvas, so the two can't drift apart.
 */

/**
 * @typedef {object} Op One fill or stroke.
 * @property {string} d Path data.
 * @property {string} [fill]
 * @property {string} [stroke]
 * @property {number} [width] The stroke's width.
 * @property {number} [alpha]
 * @property {number[]} [dash]
 */

/**
 * @typedef {object} Palette
 * @property {string} name
 * @property {string} page
 * @property {string} panel
 * @property {string} board The board's own ground.
 * @property {string} lane Every other column's ground.
 * @property {string} aim The columns under the clump in play.
 * @property {string} rim The board's edge.
 * @property {string} ink Text.
 * @property {string} faint Quiet text.
 * @property {string} accent
 * @property {string} warning
 * @property {string} eye
 * @property {string} glint
 * @property {string} spark Static.
 * @property {string} frizz A fuzzball with no color of its own.
 * @property {readonly string[]} kinds The 6 kinds' colors, by kind less 1.
 */

/** @type {Palette} */
export const MIDNIGHT = {
  name: "Midnight blue",
  page: "#0d1b2b",
  panel: "#172741",
  board: "#101f35",
  lane: "#13253f",
  aim: "#1a3052",
  rim: "#2b4470",
  ink: "#eef3fa",
  faint: "#8fa3c2",
  accent: "#4cc4ff",
  warning: "#ffb347",
  eye: "#0c1420",
  glint: "#ffffff",
  spark: "#ffe066",
  frizz: "#f4f7fb",
  kinds: ["#4cc4ff", "#f4635e", "#f6af1c", "#43c774", "#a97bf1", "#ef6bb3"],
};

/** @type {Palette} */
export const FELT = {
  name: "Classic felt",
  page: "#f3f5f7",
  panel: "#ffffff",
  board: "#e9edf2",
  lane: "#e1e6ed",
  aim: "#d3dae5",
  rim: "#b4bfce",
  ink: "#17212f",
  faint: "#5b6a80",
  accent: "#1f6fd0",
  warning: "#b85c00",
  eye: "#0c1420",
  glint: "#ffffff",
  spark: "#d99a00",
  frizz: "#39424f",
  kinds: ["#246fd1", "#d5312d", "#c88a00", "#288040", "#8b55d2", "#cc3187"],
};

export const PALETTES = [MIDNIGHT, FELT];

/** The names the design gives the 6 kinds, by kind less 1. */
export const KIND_NAMES = [
  "Blue, round",
  "Red, spiky",
  "Yellow, top-knot",
  "Green, curly",
  "Purple, fringed",
  "Pink, two tufts",
];

/**
 * @typedef {'rest' | 'blink' | 'wide' | 'happy' | 'worried' | 'asleep'} Mood
 */

/**
 * @typedef {object} Pose How a fuzzball is drawn.
 * @property {Mood} [mood]
 * @property {[number, number]} [look] Where it looks, each from -1 to 1.
 * @property {boolean} [onEnd] Fur on end, as when static runs through it.
 * @property {boolean} [frizz] Drawn with no color of its own.
 */

/**
 * Rounds a number for path data.
 *
 * @param {number} n
 * @returns {string}
 */
function f(n) {
  return String(Math.round(n * 1000) / 1000);
}

/**
 * Returns a circle as path data.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @returns {string}
 */
export function circle(cx, cy, r) {
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;
}

/**
 * Returns an ellipse as path data.
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @returns {string}
 */
function ellipse(cx, cy, rx, ry) {
  return `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0z`;
}

/**
 * Returns a line as path data.
 *
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @returns {string}
 */
function line(x1, y1, x2, y2) {
  return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
}

/**
 * Returns a number between 0 and 1 that is always the same for the same two
 * whole numbers, so the fur's unevenness never changes from one drawing to
 * the next.
 *
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
function wobble(a, b) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Returns a ring of fur bumps round a body as one path.
 *
 * @param {number} kind
 * @param {number} count
 * @param {number} at How far from the middle the bumps sit.
 * @param {number} size A bump's radius.
 * @param {number} [from] The angle of the first, in turns.
 * @param {number} [to] The angle of the last, in turns.
 * @param {number} [cy]
 * @returns {string}
 */
function bumps(kind, count, at, size, from = 0, to = 1, cy = 0) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const turn =
      from + ((to - from) * i) / (to - from === 1 ? count : count - 1);
    const a = turn * 2 * Math.PI;
    const r = size * (0.86 + 0.28 * wobble(kind, i));
    d += circle(at * Math.cos(a), cy + at * Math.sin(a), r);
  }
  return d;
}

/**
 * Returns fur standing on end round a body, as strokes.
 *
 * @param {number} kind
 * @param {number} count
 * @param {number} from How far from the middle each hair starts.
 * @param {number} to How far it reaches.
 * @returns {string}
 */
function hairs(kind, count, from, to) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.5 * wobble(kind, i + 40)) / count) * 2 * Math.PI;
    const reach = to - 0.07 * wobble(kind, i + 80);
    d += line(
      from * Math.cos(a),
      from * Math.sin(a),
      reach * Math.cos(a),
      reach * Math.sin(a),
    );
  }
  return d;
}

/**
 * Returns a star as path data.
 *
 * @param {number} points
 * @param {number} outer
 * @param {number} inner
 * @param {number} kind
 * @returns {string}
 */
function star(points, outer, inner, kind) {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * 2 * Math.PI - Math.PI / 2;
    const r =
      i % 2 === 0 ? outer - 0.06 * wobble(kind, i) * ((i / 2) % 2) : inner;
    d += `${i === 0 ? "M" : "L"}${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`;
  }
  return `${d}z`;
}

/**
 * Returns a fuzzball's body, without its face.
 *
 * Each kind has an outline of its own, so the kinds are told apart with no
 * color at all.
 *
 * @param {number} kind 1 to 6.
 * @param {string} color
 * @param {boolean} [onEnd]
 * @returns {Op[]}
 */
export function body(kind, color, onEnd = false) {
  /** @type {Op[]} */
  const ops = [];
  const fur = (/** @type {string} */ d, /** @type {number} */ width) =>
    ops.push({ d, stroke: color, width });
  if (onEnd) {
    ops.push({ d: circle(0, 0, 0.3), fill: color });
    fur(hairs(kind, 20, 0.24, 0.49), 0.05);
  }
  switch (kind) {
    case 1:
      if (!onEnd) {
        ops.push({
          d: circle(0, 0, 0.36) + bumps(1, 17, 0.37, 0.085),
          fill: color,
        });
      }
      break;
    case 2:
      if (onEnd) {
        ops.push({ d: star(10, 0.5, 0.27, 2), fill: color });
      } else {
        ops.push({
          d: star(10, 0.475, 0.3, 2),
          fill: color,
          stroke: color,
          width: 0.035,
        });
      }
      break;
    case 3:
      if (!onEnd) {
        ops.push({
          d: circle(0, 0.02, 0.35) + bumps(3, 15, 0.36, 0.08, 0, 1, 0.02),
          fill: color,
        });
      }
      fur(
        "M0.04 -0.3Q0.1 -0.46 0.25 -0.49M0.08 -0.3Q0.2 -0.4 0.36 -0.4M0 -0.3Q0 -0.44 0.1 -0.51",
        0.075,
      );
      break;
    case 4:
      if (!onEnd) {
        ops.push({
          d: circle(0, 0, 0.3) + bumps(4, 7, 0.27, 0.17, 0.02, 1.02),
          fill: color,
        });
      } else {
        ops.push({ d: bumps(4, 7, 0.2, 0.13, 0.02, 1.02), fill: color });
      }
      break;
    case 5:
      if (!onEnd) {
        ops.push({
          d: circle(0, -0.05, 0.35) + bumps(5, 9, 0.36, 0.08, 0.5, 1, -0.05),
          fill: color,
        });
      }
      fur(
        "M-0.27 0.1L-0.29 0.4M-0.14 0.2L-0.15 0.47M0 0.22L0 0.42M0.14 0.2L0.15 0.48M0.27 0.1L0.29 0.39",
        0.11,
      );
      break;
    default:
      if (!onEnd) {
        ops.push({
          d: circle(0, 0.03, 0.35) + bumps(6, 15, 0.36, 0.08, 0, 1, 0.03),
          fill: color,
        });
      }
      fur(
        "M-0.22 -0.24L-0.43 -0.36M-0.2 -0.27L-0.36 -0.47M-0.16 -0.29L-0.25 -0.5" +
          "M0.22 -0.24L0.43 -0.36M0.2 -0.27L0.36 -0.47M0.16 -0.29L0.25 -0.5",
        0.075,
      );
  }
  return ops;
}

/**
 * Returns a fuzzball's face.
 *
 * @param {Palette} palette
 * @param {Mood} mood
 * @param {[number, number]} [look]
 * @param {number} [cy] How far down the body the face sits.
 * @returns {Op[]}
 */
export function face(palette, mood, look = [0, 0], cy = 0) {
  /** @type {Op[]} */
  const ops = [];
  const apart = 0.115;
  const y = cy - 0.015;
  const ink = palette.eye;
  if (mood === "blink") {
    ops.push({
      d:
        line(-apart - 0.05, y, -apart + 0.05, y) +
        line(apart - 0.05, y, apart + 0.05, y),
      stroke: ink,
      width: 0.035,
    });
    return ops;
  }
  if (mood === "happy" || mood === "asleep") {
    const up = mood === "happy" ? -1 : 1;
    const arc = (/** @type {number} */ x) =>
      `M${f(x - 0.055)} ${f(y + 0.02 * up * -1)}Q${f(x)} ${f(y + 0.075 * up)} ${f(x + 0.055)} ${f(y + 0.02 * up * -1)}`;
    ops.push({ d: arc(-apart) + arc(apart), stroke: ink, width: 0.036 });
    return ops;
  }
  const wide = mood === "wide" || mood === "worried";
  const rx = wide ? 0.068 : 0.058;
  const ry = wide ? 0.094 : 0.08;
  const dx = look[0] * 0.035;
  const dy = look[1] * 0.035;
  ops.push({
    d:
      ellipse(-apart + dx, y + dy, rx, ry) +
      ellipse(apart + dx, y + dy, rx, ry),
    fill: ink,
  });
  const gx = -0.018 + look[0] * 0.012;
  const gy = -0.032 + look[1] * 0.012;
  ops.push({
    d:
      circle(-apart + dx + gx, y + dy + gy, wide ? 0.024 : 0.02) +
      circle(apart + dx + gx, y + dy + gy, wide ? 0.024 : 0.02),
    fill: palette.glint,
  });
  if (mood === "worried") {
    ops.push({
      d:
        line(-apart - 0.06, y - 0.125, -apart + 0.04, y - 0.155) +
        line(apart + 0.06, y - 0.125, apart - 0.04, y - 0.155),
      stroke: ink,
      width: 0.03,
    });
  }
  return ops;
}

/**
 * Returns a whole fuzzball.
 *
 * @param {Palette} palette
 * @param {number} kind 1 to 6.
 * @param {Pose} [pose]
 * @returns {Op[]}
 */
export function fuzzball(palette, kind, pose = {}) {
  const color = pose.frizz ? palette.frizz : palette.kinds[kind - 1];
  const cy = kind === 5 ? -0.05 : kind === 3 ? 0.02 : kind === 6 ? 0.03 : 0;
  return [
    ...body(kind, color, pose.onEnd ?? false),
    ...face(palette, pose.mood ?? "rest", pose.look, pose.onEnd ? 0 : cy),
  ];
}

/**
 * Returns a fuzzball as a flat shape with no face, to show that its outline
 * alone tells its kind.
 *
 * @param {number} kind
 * @param {string} color
 * @returns {Op[]}
 */
export function silhouette(kind, color) {
  return body(kind, color);
}

/**
 * Returns a bolt of static from one point to another, as a jagged line.
 *
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {number} seed Which of its shapes to draw.
 * @param {number} [jag] How far a kink strays, as a share of its length.
 * @returns {string}
 */
export function bolt(x1, y1, x2, y2, seed, jag = 0.16) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const kinks = Math.max(2, Math.round(length / 0.28));
  let d = `M${f(x1)} ${f(y1)}`;
  for (let i = 1; i < kinks; i++) {
    const t = i / kinks;
    const off = (wobble(seed, i) - 0.5) * 2 * jag * Math.min(length, 1);
    d += `L${f(x1 + dx * t + (-dy / length) * off)} ${f(y1 + dy * t + (dx / length) * off)}`;
  }
  return `${d}L${f(x2)} ${f(y2)}`;
}

/**
 * Returns a small spark, the sign of static, with its middle at 0, 0.
 *
 * @param {Palette} palette
 * @param {number} [size]
 * @returns {Op[]}
 */
export function spark(palette, size = 0.2) {
  const s = size;
  return [
    {
      d: `M${f(0.1 * s)} ${f(-s)}L${f(-0.5 * s)} ${f(0.1 * s)}L${f(0)} ${f(0.1 * s)}L${f(-0.2 * s)} ${f(s)}L${f(0.5 * s)} ${f(-0.2 * s)}L${f(0)} ${f(-0.2 * s)}z`,
      fill: palette.spark,
    },
  ];
}

/**
 * Returns a tuft of fluff, with its middle at 0, 0.
 *
 * @param {string} color
 * @param {number} seed
 * @returns {Op[]}
 */
export function tuft(color, seed) {
  const a = wobble(seed, 1) * Math.PI;
  const c = 0.07 * Math.cos(a);
  const s = 0.07 * Math.sin(a);
  return [
    {
      d: line(-c, -s, c, s) + line(-s * 0.7, c * 0.7, s * 0.7, -c * 0.7),
      stroke: color,
      width: 0.05,
    },
  ];
}

/**
 * Returns a picture as SVG elements, placed and sized.
 *
 * @param {Op[]} ops
 * @param {number} x The middle.
 * @param {number} y
 * @param {number} size A unit's length in the drawing.
 * @param {number} [turn] Degrees clockwise.
 * @returns {string}
 */
export function toSvg(ops, x, y, size, turn = 0) {
  const parts = ops.map((op) => {
    const attrs = [
      `d="${op.d}"`,
      `fill="${op.fill ?? "none"}"`,
      op.stroke
        ? `stroke="${op.stroke}" stroke-width="${f(op.width ?? 0.04)}" stroke-linecap="round" stroke-linejoin="round"`
        : "",
      op.alpha === undefined ? "" : `opacity="${op.alpha}"`,
      op.dash ? `stroke-dasharray="${op.dash.map(f).join(" ")}"` : "",
    ];
    return `<path ${attrs.filter(Boolean).join(" ")}/>`;
  });
  const spin = turn ? ` rotate(${f(turn)})` : "";
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(size)})${spin}">${parts.join("")}</g>`;
}

/**
 * Draws a picture on a canvas, placed and sized.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {Op[]} ops
 * @param {number} x The middle.
 * @param {number} y
 * @param {number} sx A unit's width in the drawing.
 * @param {number} [sy] A unit's height, where the picture is squashed.
 * @param {number} [alpha]
 */
export function paint(ctx, ops, x, y, sx, sy = sx, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const op of ops) {
    const path = pathOf(op.d);
    ctx.globalAlpha = alpha * (op.alpha ?? 1);
    if (op.fill) {
      ctx.fillStyle = op.fill;
      ctx.fill(path);
    }
    if (op.stroke) {
      ctx.strokeStyle = op.stroke;
      ctx.lineWidth = op.width ?? 0.04;
      ctx.setLineDash(op.dash ?? []);
      ctx.stroke(path);
    }
  }
  ctx.restore();
}

/** @type {Map<string, Path2D>} */
const paths = new Map();

/**
 * Returns path data as a path a canvas can draw, made once.
 *
 * @param {string} d
 * @returns {Path2D}
 */
function pathOf(d) {
  let path = paths.get(d);
  if (!path) {
    path = new Path2D(d);
    paths.set(d, path);
  }
  return path;
}
