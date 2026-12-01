/**
 * The fuzzball as a doll: a disc of one color with fur drawn as round-ended
 * strokes, in 12 cuts and 4 charges of static, dyed in 6 patterns, with the
 * eyes its faces are made of. The fuzzball's disc is 100 units across its
 * radius, with its middle at the origin.
 */

import { disc, pts, polar, r1, seeded, shape, stroke } from "./kit.mjs";

/** @import { Dye, Palette } from "./palette.mjs" */

/** The radius of the fuzzball's disc, the unit everything worn is drawn to. */
export const RADIUS = 100;

/**
 * @typedef {object} Tuft One piece of fur at the fuzzball's edge.
 * @property {"bump" | "strand" | "spike" | "dot" | "curl"} kind
 * @property {number} a Its angle, in degrees clockwise from straight up.
 * @property {number} len How far past the disc's edge its end's middle lies.
 * @property {number} w Its width, or a spike's half-angle in degrees.
 * @property {number} [lean] Degrees its end leans from straight out.
 * @property {number} [bend] How far a strand bows, as a share of its length.
 * @property {number} [x] A dot's own place, where it is not on the edge.
 * @property {number} [y]
 */

/**
 * @typedef {object} Cut A way the fur is cut.
 * @property {string} id
 * @property {string} name
 * @property {string} line What a shelf says of it.
 * @property {(rand: () => number) => Tuft[]} tufts Its fur at rest.
 */

/**
 * @typedef {object} FurMotion How the fur is moved for one frame.
 * @property {number} [sway] Degrees every tuft leans, as fur trails a move.
 * @property {number} [charge] The charge shown, where it is between two.
 * @property {[number, number, number][]} [pressed] Spans of the edge that
 *   something worn presses flat: from, to, and the share of length left.
 */

/**
 * Returns tufts spaced evenly round a span of the edge.
 *
 * @param {number} count
 * @param {(a: number, i: number) => Tuft} make
 * @param {number} [from]
 * @param {number} [to]
 * @returns {Tuft[]}
 */
function ring(count, make, from = 0, to = 360) {
  const whole = to - from >= 360;
  const step = (to - from) / (whole ? count : count - 1);
  return Array.from({ length: count }, (_, i) => make(from + i * step, i));
}

/**
 * Returns the short round fur most cuts start from.
 *
 * @param {() => number} rand
 * @param {number} [width]
 * @param {number} [count]
 * @returns {Tuft[]}
 */
function roundFur(rand, width = 34, count = 20) {
  return ring(count, (a) => ({
    kind: "bump",
    a: a + (rand() - 0.5) * 3,
    len: -1 + (rand() - 0.5) * 4,
    w: width,
  }));
}

/**
 * Returns a pom of fur standing off the edge, as a bunch is.
 *
 * @param {number} a
 * @param {number} out
 * @param {number} size
 * @returns {Tuft[]}
 */
function bunch(a, out, size) {
  const [cx, cy] = polar(RADIUS + out, a);
  /** @type {Tuft[]} */
  const tufts = [{ kind: "dot", a, len: 0, w: size, x: cx, y: cy }];
  for (let i = 0; i < 8; i++) {
    const [x, y] = polar(size * 0.42, i * 45 + 10);
    tufts.push({
      kind: "dot",
      a,
      len: 0,
      w: size * 0.4,
      x: cx + x,
      y: cy + y,
    });
  }
  return tufts;
}

/** @type {Cut[]} */
const CUT_LIST = [
  {
    id: "round",
    name: "Round",
    line: "Short and even all the way round.",
    tufts: (rand) => roundFur(rand),
  },
  {
    id: "spiky",
    name: "Spiky",
    line: "11 points, long and short in turn.",
    tufts: () =>
      ring(11, (a, i) => ({
        kind: "spike",
        a,
        len: i % 2 ? 31 : 46,
        w: 15,
      })),
  },
  {
    id: "topknot",
    name: "Top-knot",
    line: "Round, with 3 strands tied up on one side.",
    tufts: (rand) => [
      ...roundFur(rand),
      { kind: "strand", a: 22, len: 44, w: 12, lean: 4, bend: -0.2 },
      { kind: "strand", a: 33, len: 58, w: 12, lean: 12, bend: -0.24 },
      { kind: "strand", a: 46, len: 40, w: 12, lean: 24, bend: -0.3 },
    ],
  },
  {
    id: "curly",
    name: "Curly",
    line: "8 big curls.",
    tufts: () => ring(8, (a) => ({ kind: "bump", a, len: -5, w: 63 })),
  },
  {
    id: "fringe",
    name: "Fringe",
    line: "Round on top, with a long fringe below.",
    tufts: (rand) => [
      ...ring(
        13,
        (a) => ({
          kind: "bump",
          a: a + (rand() - 0.5) * 3,
          len: -1,
          w: 34,
        }),
        -114,
        114,
      ),
      ...ring(
        7,
        (a, i) => ({
          kind: "strand",
          a,
          len: 34 + 20 * Math.sin((i / 6) * Math.PI) + (i % 2) * 7,
          w: 24,
          lean: (180 - a) * 0.86,
        }),
        130,
        230,
      ),
    ],
  },
  {
    id: "tufts",
    name: "Two tufts",
    line: "Round, with a tuft standing up on each side.",
    tufts: (rand) => [
      ...roundFur(rand),
      ...[-38, 38].flatMap((at) =>
        [-13, -4, 5, 13].map(
          (off, i) =>
            /** @type {Tuft} */ ({
              kind: "strand",
              a: at + off,
              len: [28, 41, 38, 27][i],
              w: 12,
              lean: off * 0.9,
            }),
        ),
      ),
    ],
  },
  {
    id: "mohawk",
    name: "Mohawk",
    line: "Short at the sides, with a crest over the top.",
    tufts: (rand) => [
      ...roundFur(rand, 30),
      ...ring(
        7,
        (a) => ({
          kind: "strand",
          a,
          len: 30 + 28 * Math.cos((a * 2.4 * Math.PI) / 180),
          w: 17,
          lean: -a * 0.62,
        }),
        -33,
        33,
      ),
    ],
  },
  {
    id: "shaggy",
    name: "Shaggy",
    line: "Long, loose and parted on top.",
    tufts: (rand) =>
      ring(15, (a) => {
        const at = a + 12;
        const side = ((at + 180) % 360) - 180;
        return {
          kind: "strand",
          a: at,
          len: 14 + rand() * 17,
          w: 27,
          lean: Math.sign(side) * (180 - Math.abs(side)) * 0.24,
        };
      }),
  },
  {
    id: "bunches",
    name: "Bunches",
    line: "Round, with a bunch tied up on each side.",
    tufts: (rand) => [
      ...roundFur(rand),
      ...bunch(-56, 20, 54),
      ...bunch(56, 20, 54),
    ],
  },
  {
    id: "smooth",
    name: "Smooth",
    line: "Brushed almost flat.",
    tufts: () => ring(36, (a) => ({ kind: "bump", a, len: -6, w: 20 })),
  },
  {
    id: "star",
    name: "Star",
    line: "5 soft points.",
    tufts: (rand) => [
      ...roundFur(rand, 30),
      ...ring(
        5,
        (a) => /** @type {Tuft} */ ({ kind: "spike", a, len: 52, w: 27 }),
      ),
    ],
  },
  {
    id: "swirl",
    name: "Swirl",
    line: "Round, with one curl on top.",
    tufts: (rand) => [
      ...roundFur(rand),
      { kind: "curl", a: 4, len: 34, w: 13 },
    ],
  },
];

/** Every cut, by its id, in the order a shelf shows them. */
export const CUTS = Object.fromEntries(CUT_LIST.map((cut) => [cut.id, cut]));

/** The 4 charges of static, from fur brushed flat to fur on end. */
export const CHARGES = [
  { id: "sleek", name: "Sleek", line: "Fur brushed down flat." },
  { id: "soft", name: "Soft", line: "Fur at rest." },
  { id: "fluffy", name: "Fluffy", line: "Fur puffed up with a little static." },
  { id: "frizzy", name: "Frizzy", line: "Fur standing on end, with sparks." },
];

/** The 6 ways fur takes a second color. */
export const PATTERNS = [
  { id: "plain", name: "Plain", line: "One color all over." },
  { id: "tips", name: "Tips", line: "The fur's ends in a second color." },
  { id: "stripes", name: "Stripes", line: "3 stripes across." },
  { id: "spots", name: "Spots", line: "6 spots." },
  { id: "patch", name: "Patch", line: "A patch on the tummy." },
  { id: "dipped", name: "Dipped", line: "The bottom half in a second color." },
];

/**
 * Returns a value between an array's entries, at a place that may lie between
 * two of them.
 *
 * @param {number[]} values
 * @param {number} at
 * @returns {number}
 */
function between(values, at) {
  const low = Math.max(0, Math.min(values.length - 1, Math.floor(at)));
  const high = Math.min(values.length - 1, low + 1);
  return values[low] + (values[high] - values[low]) * (at - low);
}

/**
 * Returns the fur of a cut at a charge of static.
 *
 * @param {string} cutId
 * @param {number} charge From 0, sleek, to 3, frizzy. It may lie between two.
 * @returns {{tufts: Tuft[], radius: number}}
 */
export function furOf(cutId, charge) {
  const cut = CUTS[cutId];
  if (!cut) throw new Error(`No cut called ${cutId}`);
  const rand = seeded(7 + cutId.length * 131);
  const fluff = Math.max(0, Math.min(1, charge - 1));
  const frizz = Math.max(0, Math.min(1, charge - 2));
  /** @type {Tuft[]} */
  const tufts = cut.tufts(rand).map((tuft) => {
    switch (tuft.kind) {
      case "bump":
        return {
          ...tuft,
          len: tuft.len + between([-5, 0, 7, 3], charge),
          w: tuft.w * between([0.93, 1, 1.08, 0.94], charge),
        };
      case "spike":
        return {
          ...tuft,
          len: tuft.len * between([0.7, 1, 1.14, 1.34], charge),
          w: tuft.w * between([1.04, 1, 1.06, 0.82], charge),
        };
      case "strand":
        return {
          ...tuft,
          len: tuft.len * between([0.74, 1, 1.16, 1.36], charge),
          w: tuft.w * between([1.05, 1, 1.1, 0.8], charge),
          lean: (tuft.lean ?? 0) * between([1.22, 1, 0.85, 0.2], charge),
          bend: (tuft.bend ?? 0) * between([1.2, 1, 0.8, 0.1], charge),
        };
      case "dot":
        return { ...tuft, w: tuft.w * between([0.9, 1, 1.12, 1.06], charge) };
      default:
        return {
          ...tuft,
          len: tuft.len * between([0.8, 1, 1.12, 1.25], charge),
        };
    }
  });
  if (fluff > 0) {
    tufts.push(
      ...ring(22, (a) => ({
        kind: /** @type {const} */ ("bump"),
        a: a + 8,
        len: -14 + 17 * fluff + (rand() - 0.5) * 3,
        w: 25,
      })),
    );
  }
  if (frizz > 0) {
    tufts.push(
      ...ring(30, (a) => ({
        kind: /** @type {const} */ ("strand"),
        a: a + (rand() - 0.5) * 7,
        len: frizz * (25 + rand() * 20),
        w: 8.5,
        lean: 0,
      })),
    );
  }
  return { tufts, radius: RADIUS * between([0.97, 1, 1.035, 1.02], charge) };
}

/**
 * Returns whether an angle lies in a span, both in degrees from straight up.
 *
 * @param {number} a
 * @param {number} from
 * @param {number} to
 * @returns {boolean}
 */
function inSpan(a, from, to) {
  const turn = (/** @type {number} */ v) =>
    ((((v + 180) % 360) + 360) % 360) - 180;
  const at = turn(a);
  return at >= from && at <= to;
}

/**
 * Returns the two ends of a tuft, its foot inside the disc and its tip.
 *
 * @param {Tuft} tuft
 * @param {number} radius
 * @param {number} sway
 * @returns {{foot: [number, number], tip: [number, number]}}
 */
function endsOf(tuft, radius, sway) {
  const foot = polar(radius - 9, tuft.a);
  const way = polar(1, tuft.a + (tuft.lean ?? 0) + sway);
  const reach = tuft.len + 9;
  return {
    foot,
    tip: [foot[0] + way[0] * reach, foot[1] + way[1] * reach],
  };
}

/**
 * Returns the path of one tuft, and whether it is filled or stroked.
 *
 * @param {Tuft} tuft
 * @param {number} radius
 * @param {number} sway
 * @param {number} [fromShare] Where along it the path starts, for a tip.
 * @returns {{d: string, width: number, filled: boolean}}
 */
function tuftPath(tuft, radius, sway, fromShare = 0) {
  if (tuft.kind === "dot") {
    return {
      d: `M${pts(tuft.x ?? 0, tuft.y ?? 0)} l0.01 0`,
      width: tuft.w * (fromShare ? 0.5 : 1),
      filled: false,
    };
  }
  if (tuft.kind === "bump") {
    const [x, y] = polar(
      radius + tuft.len + (fromShare ? tuft.w * 0.2 : 0),
      tuft.a + sway * 0.25,
    );
    return {
      d: `M${pts(x, y)} l0.01 0`,
      width: tuft.w * (fromShare ? 0.5 : 1),
      filled: false,
    };
  }
  if (tuft.kind === "spike") {
    const tip = polar(radius + tuft.len, tuft.a + (tuft.lean ?? 0) + sway);
    const half = tuft.w * (1 - fromShare);
    const base = radius - 8 + (tuft.len + 8) * fromShare;
    const left = polar(base, tuft.a - half);
    const right = polar(base, tuft.a + half);
    return {
      d: `M${pts(...left)} L${pts(...tip)} L${pts(...right)} Z`,
      width: 9 * (1 - fromShare * 0.5),
      filled: true,
    };
  }
  if (tuft.kind === "curl") {
    const [cx, cy] = polar(radius + tuft.len * 0.95, tuft.a + sway * 0.5);
    const [fx, fy] = polar(radius - 6, tuft.a - 8);
    let d = fromShare ? "" : `M${pts(fx, fy)} `;
    const steps = 26;
    for (let i = Math.round(steps * fromShare); i <= steps; i++) {
      const share = i / steps;
      const [x, y] = polar(tuft.len * (0.86 - 0.66 * share), 200 + share * 500);
      d += `${d ? "L" : "M"}${pts(cx + x, cy + y)} `;
    }
    return { d: d.trim(), width: tuft.w, filled: false };
  }
  const { foot, tip } = endsOf(tuft, radius, sway);
  const start = [
    foot[0] + (tip[0] - foot[0]) * fromShare,
    foot[1] + (tip[1] - foot[1]) * fromShare,
  ];
  const bow = (tuft.bend ?? 0) * (tuft.len + 9);
  const mid = [
    (start[0] + tip[0]) / 2 - (tip[1] - start[1]) * (bow / (tuft.len + 9)),
    (start[1] + tip[1]) / 2 + (tip[0] - start[0]) * (bow / (tuft.len + 9)),
  ];
  return {
    d: bow
      ? `M${pts(...start)} Q${pts(...mid, ...tip)}`
      : `M${pts(...start)} L${pts(...tip)}`,
    width: tuft.w,
    filled: false,
  };
}

/**
 * Draws tufts in one color, as few paths as their widths allow.
 *
 * @param {Tuft[]} tufts
 * @param {number} radius
 * @param {number} sway
 * @param {string} color
 * @param {number} [fromShare]
 * @param {number} [grow] How much wider than itself each tuft is drawn, on
 *   every side.
 * @returns {string}
 */
function drawTufts(tufts, radius, sway, color, fromShare = 0, grow = 0) {
  /** @type {Map<string, string[]>} */
  const byWidth = new Map();
  for (const tuft of tufts) {
    const { d, width, filled } = tuftPath(tuft, radius, sway, fromShare);
    const key = `${filled ? "f" : "s"}${r1(width)}`;
    byWidth.set(key, [...(byWidth.get(key) ?? []), d]);
  }
  let out = "";
  for (const [key, paths] of byWidth) {
    const width = Number(key.slice(1)) + grow * 2;
    out +=
      key[0] === "f"
        ? shape(
            paths.join(" "),
            color,
            `stroke="${color}" stroke-width="${width}" stroke-linejoin="round"`,
          )
        : stroke(paths.join(" "), color, width);
  }
  return out;
}

let clips = 0;

/** How far a dye's rim reaches beyond the fur, in the doll's units. */
const RIM = 3;

/**
 * @typedef {object} Coat How the fur is cut, charged and dyed.
 * @property {string} cut
 * @property {number} charge
 * @property {Dye} dye
 * @property {string} [pattern]
 * @property {Dye} [second]
 */

/**
 * Draws the fuzzball's body: its fur, its disc and its pattern, on a thin
 * rim wherever the dye at the fur's edge has one.
 *
 * @param {Coat} coat
 * @param {FurMotion} [motion]
 * @returns {string}
 */
export function body(coat, motion = {}) {
  const charge = motion.charge ?? coat.charge;
  const sway = motion.sway ?? 0;
  const { tufts, radius } = furOf(coat.cut, charge);
  for (const [from, to, share] of motion.pressed ?? []) {
    for (const tuft of tufts) {
      if (tuft.kind === "dot" || !inSpan(tuft.a, from, to)) continue;
      if (tuft.kind === "bump") tuft.len -= 7 * (1 - share);
      else tuft.len *= share;
    }
  }
  const main = coat.dye.main;
  const other = coat.second ?? coat.dye;
  const second = other.main;
  const pattern = coat.pattern ?? "plain";
  const low = (/** @type {Tuft} */ tuft) =>
    tuft.kind === "dot" ? (tuft.y ?? 0) > 18 : inSpan(tuft.a - 180, -78, 78);
  const tipped = (/** @type {Tuft} */ tuft) =>
    tuft.kind !== "dot" || tuft.w < 30;
  // The tufts a pattern ends in its second color, whose rim is that dye's.
  const ends =
    pattern === "tips" ? tipped : pattern === "dipped" ? low : () => false;
  const id = `fz-clip-${++clips}`;
  const clip = `<clipPath id="${id}"><circle r="${r1(radius - 0.5)}"/></clipPath>`;
  const onDisc = (/** @type {string} */ inner) =>
    `<g clip-path="url(#${id})">${inner}</g>`;
  // Every rim is drawn before any fur, so no rim lies over a neighbor.
  const rim = coat.dye.rim;
  const endRim = other.rim ?? rim;
  let out = "";
  if (rim) {
    out +=
      drawTufts(
        tufts.filter((tuft) => !ends(tuft)),
        radius,
        sway,
        rim,
        0,
        RIM,
      ) + disc(0, 0, radius + RIM, rim);
  }
  if (endRim)
    out += drawTufts(tufts.filter(ends), radius, sway, endRim, 0, RIM);
  if (pattern === "dipped" && other.rim) {
    // The disc's lower half is dipped too, and shows between the tufts.
    out +=
      `<clipPath id="${id}-low"><rect x="-140" y="20" width="280" height="140"/></clipPath>` +
      `<g clip-path="url(#${id}-low)">${disc(0, 0, radius + RIM, other.rim)}</g>`;
  }
  if (pattern === "dipped") {
    out += drawTufts(
      tufts.filter((tuft) => !low(tuft)),
      radius,
      sway,
      main,
    );
    out += drawTufts(tufts.filter(low), radius, sway, second);
  } else {
    out += drawTufts(tufts, radius, sway, main);
  }
  out += disc(0, 0, radius, main);
  if (pattern === "tips") {
    out += drawTufts(tufts.filter(tipped), radius, sway, second, 0.58);
  } else if (pattern === "stripes") {
    out +=
      clip +
      onDisc(
        [-70, 26, 62]
          .map(
            (y) =>
              `<rect x="-120" y="${y}" width="240" height="20" fill="${second}"/>`,
          )
          .join(""),
      );
  } else if (pattern === "spots") {
    out += [
      [-54, -46, 13],
      [42, -58, 10],
      [64, 22, 14],
      [-62, 32, 11],
      [-10, 62, 13],
      [32, 68, 9],
    ]
      .map(([x, y, size]) => disc(x, y, size, second))
      .join("");
  } else if (pattern === "patch") {
    out +=
      clip +
      onDisc(`<ellipse cx="0" cy="62" rx="56" ry="46" fill="${second}"/>`);
  } else if (pattern === "dipped") {
    out +=
      clip +
      onDisc(
        `<rect x="-120" y="20" width="240" height="120" fill="${second}"/>`,
      );
  }
  return out;
}

/**
 * Draws the sparks round a fuzzball whose fur is on end.
 *
 * @param {Palette} palette
 * @param {number} [strength] From 0, none, to 1.
 * @param {number} [turn] Degrees the ring of sparks is turned, to flicker.
 * @returns {string}
 */
export function sparks(palette, strength = 1, turn = 0) {
  if (strength <= 0) return "";
  let out = "";
  for (const [i, a] of [-58, 20, 96, 168, 236].entries()) {
    const [x, y] = polar(150 + (i % 2) * 12, a + turn);
    const s = 9 + (i % 3) * 2.5;
    out += stroke(
      `M${pts(x - s, y - s)} L${pts(x + s * 0.2, y - s * 0.1)} L${pts(x - s * 0.3, y + s * 0.2)} L${pts(x + s, y + s)}`,
      palette.spark,
      5,
      `opacity="${r1(strength)}"`,
    );
  }
  return out;
}

/** The faces a fuzzball makes, each a way its eyes are drawn. */
export const FACES = /** @type {const} */ ([
  "rest",
  "blink",
  "wide",
  "happy",
  "cross",
  "sleepy",
  "wink",
]);

/**
 * @typedef {(typeof FACES)[number]} Face
 */

/** Where each eye's middle lies, and how big it is at rest. */
export const EYES = { apart: 22, y: -6, rx: 13, ry: 17 };

/**
 * Draws the fuzzball's eyes.
 *
 * @param {Face} face
 * @param {Palette} palette
 * @param {{dx?: number, dy?: number}} [gaze] Where the eyes look, in units.
 * @returns {string}
 */
export function eyes(face, palette, gaze = {}) {
  const dx = gaze.dx ?? 0;
  const dy = gaze.dy ?? 0;
  const ink = palette.eye;
  let out = "";
  for (const side of [-1, 1]) {
    const cx = side * EYES.apart + dx;
    const cy = EYES.y + dy;
    const kind = face === "wink" ? (side < 0 ? "rest" : "happy") : face;
    if (kind === "blink") {
      out += stroke(
        `M${pts(cx - 11, cy + 3)} L${pts(cx + 11, cy + 3)}`,
        ink,
        5.6,
      );
    } else if (kind === "happy") {
      out += stroke(
        `M${pts(cx - 12, cy + 5)} Q${pts(cx, cy - 16, cx + 12, cy + 5)}`,
        ink,
        6.4,
      );
    } else if (kind === "cross") {
      out += stroke(
        `M${pts(cx - side * 10, cy - 11)} L${pts(cx + side * 7, cy)} L${pts(cx - side * 10, cy + 11)}`,
        ink,
        6,
      );
    } else if (kind === "sleepy") {
      out +=
        shape(
          `M${pts(cx - EYES.rx, cy + 1)} A${pts(EYES.rx, EYES.ry * 0.8)} 0 0 0 ${pts(cx + EYES.rx, cy + 1)} Z`,
          ink,
        ) +
        stroke(
          `M${pts(cx - EYES.rx - 1, cy + 1)} L${pts(cx + EYES.rx + 1, cy + 1)}`,
          ink,
          4.4,
        );
    } else {
      const grow = kind === "wide" ? 1.16 : 1;
      out +=
        `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(EYES.rx * grow)}" ry="${r1(EYES.ry * grow)}" fill="${ink}"/>` +
        disc(
          cx + 3.8 + dx * 0.12,
          cy - 7 + dy * 0.12,
          4.4 * grow,
          palette.glint,
        );
    }
  }
  return out;
}
