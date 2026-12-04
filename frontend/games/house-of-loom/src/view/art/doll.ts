// The fuzzball as a doll, docs/archive/fuzz-dress-up/art/doll.mjs ported line
// for line on the kit: a disc of one color with fur drawn as round-ended
// strokes, in 12 cuts and at any charge of static from Sleek to Frizzy, dyed in
// 6 patterns, on a thin rim wherever the dye at the fur's edge has one. The
// fuzzball's disc is 100 units across its radius, its middle at the origin, y
// down.

import { createXorshift } from "@fz/core/random";
import { type PaintCommand, rect } from "@fz/phaser/shapes";
import type { CutId } from "../../rules/catalog/cuts";
import type { PatternId } from "../../rules/catalog/patterns";
import type { DyeInks } from "./art_palette";
import {
  type Art,
  boxPath,
  disc,
  group,
  oval,
  ovalPath,
  polar,
  pts,
  r1,
  shape,
  stroke,
} from "./kit";

/** The radius of the fuzzball's disc, the unit everything worn is drawn to. */
export const RADIUS = 100;

/** Says where a piece of fur lies: its angle, in degrees clockwise from straight up, how far past the disc's edge its end's middle lies, and its width, or a spike's half-angle in degrees. */
interface TuftPlace {
  readonly a: number;
  readonly len: number;
  readonly w: number;
}

/** Describes a round bump of fur at the edge, drawn as a dot of its width. */
export interface Bump extends TuftPlace {
  readonly kind: "bump";
}

/** Describes a strand of fur from inside the disc out past its edge, its end leaning some degrees from straight out, and bowing a share of its length where it bows. */
export interface Strand extends TuftPlace {
  readonly kind: "strand";
  readonly lean: number;
  readonly bend?: number;
}

/** Describes a point of fur, a filled triangle from the disc's edge out to its tip, which no cut leans. */
export interface Spike extends TuftPlace {
  readonly kind: "spike";
}

/** Describes a dot of fur at a place of its own, off the edge, as a bunch is drawn. */
export interface Dot extends TuftPlace {
  readonly kind: "dot";
  readonly x: number;
  readonly y: number;
}

/** Describes a curl of fur standing off the edge, wound inward from its foot. */
export interface Curl extends TuftPlace {
  readonly kind: "curl";
}

/** Describes one piece of fur at the fuzzball's edge. */
export type Tuft = Bump | Strand | Spike | Dot | Curl;

/** Describes the fur of a cut at a charge: its tufts and its disc's radius. */
export interface Fur {
  readonly tufts: readonly Tuft[];
  readonly radius: number;
}

/** Describes a span of the edge something worn presses flat: from and to, in degrees from straight up, and the share of the fur's length left. */
export type Press = readonly [from: number, to: number, share: number];

/** Describes how the fur is moved for one frame. */
export interface FurMotion {
  /** Degrees every tuft leans, as fur trails a move. */
  readonly sway?: number;
  /** The charge shown, where it is between two. */
  readonly charge?: number;
  /** The spans of the edge that something worn presses flat. */
  readonly pressed?: readonly Press[];
}

/** Describes how the fur is cut, charged and dyed. */
export interface Coat {
  readonly cut: CutId;
  /** From 0, Sleek, to 3, Frizzy. */
  readonly charge: number;
  readonly dye: DyeInks;
  /** Its pattern, Plain where it gives none. */
  readonly pattern?: PatternId;
  /** The second dye its pattern takes, its first where it gives none. */
  readonly second?: DyeInks;
}

/** Returns tufts spaced evenly round a span of the edge, each made from its angle and its place in the row. */
function ring<T extends Tuft>(
  count: number,
  make: (a: number, i: number) => T,
  from = 0,
  to = 360,
): readonly T[] {
  const whole = to - from >= 360;
  const step = (to - from) / (whole ? count : count - 1);
  return Array.from({ length: count }, (_, i) => make(from + i * step, i));
}

/** Returns the short round fur most cuts start from. */
function roundFur(rand: () => number, width = 34, count = 20): readonly Bump[] {
  return ring(count, (a) => ({
    kind: "bump",
    a: a + (rand() - 0.5) * 3,
    len: -1 + (rand() - 0.5) * 4,
    w: width,
  }));
}

/** Returns a pom of fur standing off the edge, as a bunch is. */
function bunch(a: number, out: number, size: number): readonly Dot[] {
  const [cx, cy] = polar(RADIUS + out, a);
  const tufts: Dot[] = [{ kind: "dot", a, len: 0, w: size, x: cx, y: cy }];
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

/** The two tufts' strands, each beside where its tuft stands: how far round from there, and its length. */
const TWO_TUFTS = [
  [-13, 28],
  [-4, 41],
  [5, 38],
  [13, 27],
] as const satisfies readonly (readonly [off: number, len: number])[];

/** Each cut's fur at rest, made from a seeded source of numbers, in the order a shelf shows the cuts. */
const CUT_TUFTS = {
  round: (rand) => roundFur(rand),
  spiky: () =>
    ring(11, (a, i) => ({
      kind: "spike",
      a,
      len: i % 2 ? 31 : 46,
      w: 15,
    })),
  topknot: (rand) => [
    ...roundFur(rand),
    { kind: "strand", a: 22, len: 44, w: 12, lean: 4, bend: -0.2 },
    { kind: "strand", a: 33, len: 58, w: 12, lean: 12, bend: -0.24 },
    { kind: "strand", a: 46, len: 40, w: 12, lean: 24, bend: -0.3 },
  ],
  curly: () => ring(8, (a) => ({ kind: "bump", a, len: -5, w: 63 })),
  fringe: (rand) => [
    ...ring(
      13,
      (a): Bump => ({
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
      (a, i): Strand => ({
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
  tufts: (rand) => [
    ...roundFur(rand),
    ...[-38, 38].flatMap((at) =>
      TWO_TUFTS.map(([off, len]): Strand => ({
        kind: "strand",
        a: at + off,
        len,
        w: 12,
        lean: off * 0.9,
      })),
    ),
  ],
  mohawk: (rand) => [
    ...roundFur(rand, 30),
    ...ring(
      7,
      (a): Strand => ({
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
  shaggy: (rand) =>
    ring(15, (a): Strand => {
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
  bunches: (rand) => [
    ...roundFur(rand),
    ...bunch(-56, 20, 54),
    ...bunch(56, 20, 54),
  ],
  smooth: () => ring(36, (a) => ({ kind: "bump", a, len: -6, w: 20 })),
  star: (rand) => [
    ...roundFur(rand, 30),
    ...ring(5, (a): Spike => ({ kind: "spike", a, len: 52, w: 27 })),
  ],
  swirl: (rand) => [...roundFur(rand), { kind: "curl", a: 4, len: 34, w: 13 }],
} as const satisfies Readonly<
  Record<CutId, (rand: () => number) => readonly Tuft[]>
>;

/** Returns a value between an array's entries, at a place that may lie between two of them. */
function between(values: readonly number[], at: number): number {
  const low = Math.max(0, Math.min(values.length - 1, Math.floor(at)));
  const high = Math.min(values.length - 1, low + 1);
  const from = values[low] ?? 0;
  return from + ((values[high] ?? 0) - from) * (at - low);
}

/** Returns a tuft of a cut's fur as it lies at a charge, from 0, Sleek, to 3, Frizzy, which may lie between two. */
function charged(tuft: Tuft, charge: number): Tuft {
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
        lean: tuft.lean * between([1.22, 1, 0.85, 0.2], charge),
        bend: (tuft.bend ?? 0) * between([1.2, 1, 0.8, 0.1], charge),
      };
    case "dot":
      return { ...tuft, w: tuft.w * between([0.9, 1, 1.12, 1.06], charge) };
    case "curl":
      return {
        ...tuft,
        len: tuft.len * between([0.8, 1, 1.12, 1.25], charge),
      };
  }
}

/** Returns the fur of a cut at a charge of static, from 0, Sleek, to 3, Frizzy, which may lie between two. */
export function furOf(cutId: CutId, charge: number): Fur {
  const rand = createXorshift(7 + cutId.length * 131);
  const fluff = Math.max(0, Math.min(1, charge - 1));
  const frizz = Math.max(0, Math.min(1, charge - 2));
  const tufts = CUT_TUFTS[cutId](rand).map((tuft) => charged(tuft, charge));
  if (fluff > 0) {
    tufts.push(
      ...ring(22, (a): Bump => ({
        kind: "bump",
        a: a + 8,
        len: -14 + 17 * fluff + (rand() - 0.5) * 3,
        w: 25,
      })),
    );
  }
  if (frizz > 0) {
    tufts.push(
      ...ring(30, (a): Strand => ({
        kind: "strand",
        a: a + (rand() - 0.5) * 7,
        len: frizz * (25 + rand() * 20),
        w: 8.5,
        lean: 0,
      })),
    );
  }
  return { tufts, radius: RADIUS * between([0.97, 1, 1.035, 1.02], charge) };
}

/** Returns whether an angle lies in a span, both in degrees from straight up. */
function inSpan(a: number, from: number, to: number): boolean {
  const turn = (v: number): number => ((((v + 180) % 360) + 360) % 360) - 180;
  const at = turn(a);
  return at >= from && at <= to;
}

/** Returns a tuft pressed flat by what is worn over the spans of the edge it lies in, a dot as it is. */
export function pressedBy(tuft: Tuft, pressed: readonly Press[]): Tuft {
  let len = tuft.len;
  for (const [from, to, share] of pressed) {
    if (tuft.kind === "dot" || !inSpan(tuft.a, from, to)) continue;
    if (tuft.kind === "bump") len -= 7 * (1 - share);
    else len *= share;
  }
  return len === tuft.len ? tuft : { ...tuft, len };
}

/** Returns the two ends of a strand, its foot inside the disc and its tip. */
function endsOf(
  tuft: Strand,
  radius: number,
  sway: number,
): {
  readonly foot: readonly [number, number];
  readonly tip: readonly [number, number];
} {
  const foot = polar(radius - 9, tuft.a);
  const way = polar(1, tuft.a + tuft.lean + sway);
  const reach = tuft.len + 9;
  return {
    foot,
    tip: [foot[0] + way[0] * reach, foot[1] + way[1] * reach],
  };
}

/** Describes one tuft's path: its `d`, how wide it is drawn, and whether it is filled as well as stroked. */
export interface TuftPath {
  readonly d: string;
  readonly width: number;
  readonly filled: boolean;
}

/** Returns the path of one tuft, from a share of the way along it, for a tip, and whether it is filled or stroked. */
export function tuftPath(
  tuft: Tuft,
  radius: number,
  sway: number,
  fromShare = 0,
): TuftPath {
  switch (tuft.kind) {
    case "dot":
      return {
        d: `M${pts(tuft.x, tuft.y)} l0.01 0`,
        width: tuft.w * (fromShare ? 0.5 : 1),
        filled: false,
      };
    case "bump": {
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
    case "spike": {
      const tip = polar(radius + tuft.len, tuft.a + sway);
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
    case "curl": {
      const [cx, cy] = polar(radius + tuft.len * 0.95, tuft.a + sway * 0.5);
      const [fx, fy] = polar(radius - 6, tuft.a - 8);
      let d = fromShare ? "" : `M${pts(fx, fy)} `;
      const steps = 26;
      for (let i = Math.round(steps * fromShare); i <= steps; i++) {
        const share = i / steps;
        const [x, y] = polar(
          tuft.len * (0.86 - 0.66 * share),
          200 + share * 500,
        );
        d += `${d ? "L" : "M"}${pts(cx + x, cy + y)} `;
      }
      return { d: d.trim(), width: tuft.w, filled: false };
    }
    case "strand": {
      const { foot, tip } = endsOf(tuft, radius, sway);
      const start = [
        foot[0] + (tip[0] - foot[0]) * fromShare,
        foot[1] + (tip[1] - foot[1]) * fromShare,
      ] as const;
      const bow = (tuft.bend ?? 0) * (tuft.len + 9);
      const mid = [
        (start[0] + tip[0]) / 2 - (tip[1] - start[1]) * (bow / (tuft.len + 9)),
        (start[1] + tip[1]) / 2 + (tip[0] - start[0]) * (bow / (tuft.len + 9)),
      ] as const;
      return {
        d: bow
          ? `M${pts(...start)} Q${pts(...mid, ...tip)}`
          : `M${pts(...start)} L${pts(...tip)}`,
        width: tuft.w,
        filled: false,
      };
    }
  }
}

/** Describes the tufts' paths of one width, filled or stroked alone, which are drawn as one path. */
interface SameWidth {
  readonly filled: boolean;
  readonly width: number;
  readonly paths: string[];
}

/**
 * Returns tufts' paths drawn in one color, as few paths as their widths
 * allow, each drawn so much wider than itself on every side.
 */
function drawTufts(tufts: readonly TuftPath[], color: number, grow = 0): Art {
  const byWidth = new Map<string, SameWidth>();
  for (const { d, width, filled } of tufts) {
    const rounded = r1(width);
    const key = `${filled ? "f" : "s"}${String(rounded)}`;
    const same = byWidth.get(key);
    if (same === undefined) {
      byWidth.set(key, { filled, width: rounded, paths: [d] });
    } else {
      same.paths.push(d);
    }
  }
  const out: PaintCommand[] = [];
  for (const { filled, width: drawn, paths } of byWidth.values()) {
    const width = drawn + grow * 2;
    out.push(
      ...(filled
        ? shape(paths.join(" "), color, { stroke: { color, width } })
        : stroke(paths.join(" "), color, width)),
    );
  }
  return out;
}

/** How far a dye's rim reaches beyond the fur, in the doll's units. */
const RIM = 3;

/** Where the stripes of Stripes lie, each 20 units tall, across the disc. */
const STRIPES = [-70, 26, 62] as const satisfies readonly number[];

/** Where each spot of Spots lies, and how big it is. */
const SPOTS = [
  [-54, -46, 13],
  [42, -58, 10],
  [64, 22, 14],
  [-62, 32, 11],
  [-10, 62, 13],
  [32, 68, 9],
] as const satisfies readonly (readonly [x: number, y: number, size: number])[];

/** Returns whether a tuft lies in the fur's lower half, which Dipped dyes. */
function low(tuft: Tuft): boolean {
  return tuft.kind === "dot" ? tuft.y > 18 : inSpan(tuft.a - 180, -78, 78);
}

/** Returns whether a tuft's end takes the second dye in Tips: all but a bunch's middle. */
function tipped(tuft: Tuft): boolean {
  return tuft.kind !== "dot" || tuft.w < 30;
}

/** Returns which tufts a pattern ends in its second dye, whose rim is that dye's. */
function endsIn(pattern: PatternId): (tuft: Tuft) => boolean {
  switch (pattern) {
    case "tips":
      return tipped;
    case "dipped":
      return low;
    case "plain":
    case "stripes":
    case "spots":
    case "patch":
      return () => false;
  }
}

/** Describes fur as it is drawn for a frame: its tufts and its radius, and the degrees it leans. */
interface SwayingFur extends Fur {
  readonly sway: number;
}

/** Returns what a pattern draws over the fur and the disc, in its second dye, `stripes`, `patch` and `dipped` clipped to the disc. */
function patternOver(pattern: PatternId, fur: SwayingFur, second: number): Art {
  const { tufts, radius, sway } = fur;
  const onDisc = (inner: Art): Art =>
    group("", inner, {
      clip: { d: ovalPath(0, 0, radius - 0.5, radius - 0.5) },
    });
  switch (pattern) {
    case "plain":
      return [];
    case "tips":
      return drawTufts(
        tufts.filter(tipped).map((tuft) => tuftPath(tuft, radius, sway, 0.58)),
        second,
      );
    case "stripes":
      return onDisc(
        STRIPES.map((y) =>
          rect({ x: -120, y, width: 240, height: 20 }, { color: second }),
        ),
      );
    case "spots":
      return SPOTS.flatMap(([x, y, size]) => disc(x, y, size, second));
    case "patch":
      return onDisc(oval(0, 62, 56, 46, second));
    case "dipped":
      return onDisc([
        rect({ x: -120, y: 20, width: 240, height: 120 }, { color: second }),
      ]);
  }
}

/**
 * Returns the fuzzball's body: its fur, its disc and its pattern, on a
 * thin rim wherever the dye at the fur's edge has one.
 *
 * Every rim is drawn before any fur, so no rim lies over a neighbor; the
 * tufts a pattern ends in its second dye wear that dye's rim, and Dipped's
 * lower half of the disc shows its rim between the tufts.
 */
export function body(coat: Coat, motion: FurMotion = {}): Art {
  const charge = motion.charge ?? coat.charge;
  const sway = motion.sway ?? 0;
  const fur = furOf(coat.cut, charge);
  const { radius } = fur;
  const tufts = fur.tufts.map((tuft) => pressedBy(tuft, motion.pressed ?? []));
  // Each tuft's path is worked out once, for every pass that draws it.
  const laid = tufts.map(
    (tuft) => [tuft, tuftPath(tuft, radius, sway)] as const,
  );
  const pathsOf = (keep: (tuft: Tuft) => boolean): readonly TuftPath[] =>
    laid.flatMap(([tuft, path]) => (keep(tuft) ? [path] : []));
  const main = coat.dye.main;
  const other = coat.second ?? coat.dye;
  const second = other.main;
  const pattern = coat.pattern ?? "plain";
  const ends = endsIn(pattern);
  const rim = coat.dye.rim;
  const endRim = other.rim ?? rim;
  const out: PaintCommand[] = [];
  if (rim !== undefined) {
    out.push(
      ...drawTufts(
        pathsOf((tuft) => !ends(tuft)),
        rim,
        RIM,
      ),
      ...disc(0, 0, radius + RIM, rim),
    );
  }
  if (endRim !== undefined) {
    out.push(...drawTufts(pathsOf(ends), endRim, RIM));
  }
  if (pattern === "dipped" && other.rim !== undefined) {
    out.push(
      ...group("", disc(0, 0, radius + RIM, other.rim), {
        clip: { d: boxPath(-140, 20, 280, 140) },
      }),
    );
  }
  if (pattern === "dipped") {
    out.push(
      ...drawTufts(
        pathsOf((tuft) => !low(tuft)),
        main,
      ),
      ...drawTufts(pathsOf(low), second),
    );
  } else {
    out.push(
      ...drawTufts(
        laid.map(([, path]) => path),
        main,
      ),
    );
  }
  out.push(
    ...disc(0, 0, radius, main),
    ...patternOver(pattern, { tufts, radius, sway }, second),
  );
  return out;
}
