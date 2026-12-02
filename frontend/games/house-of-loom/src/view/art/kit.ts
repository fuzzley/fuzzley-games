// The design's drawing kit, docs/fuzz-dress-up/art/kit.mjs, ported on
// @fz/phaser/shapes' paths and groups: each function of the same name and
// arguments as the design's, returning paint commands where the design's
// returns SVG text, so a drawing ports line for line, its `+` a spread.
// Colors are the numbers Phaser takes. What the design writes on an element
// beyond its shape, its `more`, is a record: an opacity is a group's alpha,
// so a stroke, or a shape filled and stroked, shows it once.

import type { Clip, FillRule, PaintCommand } from "@fz/phaser/shapes";
import * as shapes from "@fz/phaser/shapes";
import type { ColorMode } from "@fz/style/themes";

/** A drawing, or a part of one: paint commands, each over those before it. */
export type Art = readonly PaintCommand[];

/** Says where a drawing is laid down: at an opacity, and moved by a transform in SVG's words, as the design writes them on an element. */
export interface More {
  /** Its opacity, the alpha of a group it is laid down in. */
  readonly opacity?: number;
  /** Its transform, as SVG writes one, the transform of that group. */
  readonly transform?: string;
}

/** Describes the outline the design draws round a filled shape: its color and how wide it is, its corners round. */
export interface Outline {
  readonly color: number;
  readonly width: number;
}

/** Says what the design writes on a filled shape: where it is laid down, its outline and its fill's rule. */
export interface ShapeMore extends More {
  /**
   * Its outline, as the design's `stroke`, `stroke-width` and
   * `stroke-linejoin="round"`, written as given. A path's stroke has round
   * ends too, where the design's has none, which shows only on a part of
   * the shape left open.
   */
  readonly stroke?: Outline;
  /** Its fill's rule, as the design's `fill-rule`. */
  readonly rule?: FillRule;
}

/** Says what the design writes on a stroke: where it is laid down, and its dash. */
export interface StrokeMore extends More {
  /** Its dashes and gaps in turn, as the design's `stroke-dasharray` writes them. */
  readonly dash?: string;
}

/** Says what the design writes on a group beyond its transform: its opacity and its clip. */
export interface GroupMore extends Pick<More, "opacity"> {
  /** The path it is clipped to, in its space after its transform. */
  readonly clip?: Clip;
}

/** The ink of a shadow on the ground, the fuzzball's or a standing piece's, by the palette's mode. */
export const SHADOW_INKS = {
  dark: 0x050a14,
  light: 0x3a4658,
} as const satisfies Readonly<Record<ColorMode, number>>;

/** Returns a number rounded to one decimal place, as it is written into a path. */
export function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Returns a seeded source of numbers from 0 up to 1, so a drawing comes out the same every time. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = nextSeed(state);
    return state / 4294967296;
  };
}

/** Returns the state a seeded source of numbers steps to from a state other than 0, by the design's xorshift: a whole number from 1 to 2³² − 1, which `seeded()` divides by 2³² for its number. */
export function nextSeed(state: number): number {
  const shifted = (state ^ (state << 13)) >>> 0;
  const mixed = shifted ^ (shifted >>> 17);
  return (mixed ^ (mixed << 5)) >>> 0;
}

/**
 * Returns a color mixed `share` of the way from one color to another.
 *
 * It rounds as the design's kit does, which `mixColors()`, weighing the two
 * colors, doesn't for some channels that come to a half.
 */
export function mix(from: number, to: number, share: number): number {
  const channel = (shift: number): number => {
    const start = (from >> shift) & 0xff;
    return Math.round(start + (((to >> shift) & 0xff) - start) * share);
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** Returns an angle given in degrees, in radians. */
export function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Returns the point a distance from the middle at an angle, the angle in degrees clockwise from straight up. */
export function polar(
  radius: number,
  degrees: number,
): readonly [x: number, y: number] {
  const a = radians(degrees);
  return [radius * Math.sin(a), -radius * Math.cos(a)];
}

/** Returns points written as the numbers of a path, each rounded. */
export function pts(...numbers: readonly number[]): string {
  return numbers.map(r1).join(" ");
}

/**
 * Returns a drawing laid down where the design writes it: as it is, or in
 * a group at its opacity, moved by its transform and then by the turn
 * given, a transform in SVG's words.
 */
function placed(art: Art, more: More, turn = ""): Art {
  const transform = [more.transform ?? "", turn].join(" ").trim();
  const { opacity } = more;
  return group(transform, art, opacity === undefined ? {} : { opacity });
}

/** Returns a filled shape. */
export function shape(d: string, fill: number, more: ShapeMore = {}): Art {
  const { stroke: outline, rule } = more;
  return placed(
    [
      shapes.path(d, {
        fill: { color: fill, ...(rule === undefined ? {} : { rule }) },
        ...(outline === undefined ? {} : { stroke: outline }),
      }),
    ],
    more,
  );
}

/** Returns a line with round ends and round corners, the way fur and yarn are drawn. */
export function stroke(
  d: string,
  color: number,
  width: number,
  more: StrokeMore = {},
): Art {
  const dash = more.dash
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  return placed(
    [
      shapes.path(d, {
        stroke: {
          color,
          width: r1(width),
          ...(dash === undefined ? {} : { dash }),
        },
      }),
    ],
    more,
  );
}

/** Returns a row of stitches along a path, the mark of something sewn from felt. */
export function stitch(
  d: string,
  color: number,
  width = 2.2,
  dash = "5 6",
): Art {
  return stroke(d, color, width, { dash });
}

/** Returns a disc. */
export function disc(
  cx: number,
  cy: number,
  radius: number,
  fill: number,
  more: More = {},
): Art {
  return placed(
    [shapes.circle({ x: r1(cx), y: r1(cy) }, r1(radius), { color: fill })],
    more,
  );
}

/**
 * Returns the path of an oval, each of its numbers rounded as the design
 * writes an ellipse's: two arcs from its left to its right and back, so a
 * clip takes a disc or an oval.
 */
export function ovalPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): string {
  const [x, y, across, down] = [r1(cx), r1(cy), r1(rx), r1(ry)];
  const arc = `A${String(across)} ${String(down)} 0 1 0`;
  const left = `${String(r1(x - across))} ${String(y)}`;
  const right = `${String(r1(x + across))} ${String(y)}`;
  return `M${left} ${arc} ${right} ${arc} ${left} Z`;
}

/** Returns an oval, turned about its middle by some degrees clockwise. */
export function oval(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: number,
  turn = 0,
  more: More = {},
): Art {
  return placed(
    [shapes.path(ovalPath(cx, cy, rx, ry), { fill: { color: fill } })],
    more,
    turn ? `rotate(${pts(turn, cx, cy)})` : "",
  );
}

/** Returns the path of a rectangle, each of its numbers rounded as the design writes a rectangle's, so a clip takes one. */
export function boxPath(
  x: number,
  y: number,
  width: number,
  height: number,
): string {
  const [left, top] = [r1(x), r1(y)];
  return `M${pts(left, top)} H${String(r1(left + r1(width)))} V${String(r1(top + r1(height)))} H${String(left)} Z`;
}

/**
 * Returns the outline of a rectangle with round corners as SVG strokes a
 * rectangle's, each of its numbers rounded as the design writes one: from
 * the top of its left corner clockwise, so a dash along it starts where
 * the design's does, and its corners no rounder than half its shorter side.
 */
export function roundBoxPath(
  x: number,
  y: number,
  width: number,
  height: number,
  corner: number,
): string {
  const [left, top] = [r1(x), r1(y)];
  const [right, bottom] = [r1(left + r1(width)), r1(top + r1(height))];
  const round = Math.min(r1(corner), (right - left) / 2, (bottom - top) / 2);
  const arc = `A${pts(round, round)} 0 0 1`;
  return [
    `M${pts(left + round, top)} H${pts(right - round)} ${arc} ${pts(right, top + round)}`,
    `V${pts(bottom - round)} ${arc} ${pts(right - round, bottom)}`,
    `H${pts(left + round)} ${arc} ${pts(left, bottom - round)}`,
    `V${pts(top + round)} ${arc} ${pts(left + round, top)} Z`,
  ].join(" ");
}

/** Returns a rectangle with round corners, turned about its middle by some degrees clockwise. */
export function box(
  x: number,
  y: number,
  width: number,
  height: number,
  corner: number,
  fill: number,
  turn = 0,
  more: More = {},
): Art {
  return placed(
    [
      shapes.roundRect(
        { x: r1(x), y: r1(y), width: r1(width), height: r1(height) },
        r1(corner),
        { color: fill },
      ),
    ],
    more,
    turn ? `rotate(${pts(turn, x + width / 2, y + height / 2)})` : "",
  );
}

/** Returns drawings wrapped in a group, moved, turned or scaled together by a transform in SVG's words, as they are where it has none and nothing more. */
export function group(
  transform: string,
  inner: Art,
  more: GroupMore = {},
): Art {
  const { opacity, clip } = more;
  if (transform === "" && opacity === undefined && clip === undefined) {
    return inner;
  }
  return [
    shapes.group(inner, {
      ...(transform === "" ? {} : { transform }),
      ...(opacity === undefined ? {} : { alpha: opacity }),
      ...(clip === undefined ? {} : { clip }),
    }),
  ];
}

/** Returns the path of a star, turned some degrees clockwise, its inner corners a share of its radius. */
export function starPath(
  cx: number,
  cy: number,
  radius: number,
  turn = 0,
  points = 5,
  inner = 0.48,
): string {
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

/** Returns a star with soft corners. */
export function star(
  cx: number,
  cy: number,
  radius: number,
  fill: number,
  turn = 0,
): Art {
  const d = starPath(cx, cy, radius * 0.86, turn);
  return shape(d, fill, { stroke: { color: fill, width: r1(radius * 0.28) } });
}

/** Returns a pom-pom: a disc with a scalloped edge, a fuzzball's small cousin. */
export function pom(
  cx: number,
  cy: number,
  radius: number,
  fill: number,
  bumps = 9,
): Art {
  let d = "";
  for (let i = 0; i < bumps; i++) {
    const [x, y] = polar(radius * 0.74, (i * 360) / bumps + 12);
    d += `M${pts(cx + x, cy + y)} l0.01 0 `;
  }
  return [
    ...disc(cx, cy, radius * 0.8, fill),
    ...stroke(d.trim(), fill, radius * 0.62),
  ];
}

/** Returns a sewn-on button with two holes. */
export function button(
  cx: number,
  cy: number,
  radius: number,
  fill: number,
  holes: number,
): Art {
  return [
    ...disc(cx, cy, radius, fill),
    ...disc(cx - radius * 0.3, cy, radius * 0.16, holes),
    ...disc(cx + radius * 0.3, cy, radius * 0.16, holes),
  ];
}

/** Returns a flower: round petals about a middle, turned some degrees clockwise. */
export function flower(
  cx: number,
  cy: number,
  radius: number,
  petal: number,
  middle: number,
  petals = 6,
  turn = 0,
): Art {
  let d = "";
  for (let i = 0; i < petals; i++) {
    const [x, y] = polar(radius * 0.56, turn + (i * 360) / petals);
    d += `M${pts(cx + x, cy + y)} l0.01 0 `;
  }
  return [
    ...stroke(d.trim(), petal, radius * 0.78),
    ...disc(cx, cy, radius * 0.34, middle),
  ];
}

/** Returns a bow: two loops, a knot and, where asked, two tails. */
export function bow(
  cx: number,
  cy: number,
  width: number,
  fill: number,
  dark: number,
  tails = false,
): Art {
  const w = width / 2;
  const h = width * 0.3;
  const loop = (s: number): string =>
    `M${pts(cx, cy)} C${pts(cx + s * w * 0.5, cy - h * 1.5, cx + s * w, cy - h * 1.1, cx + s * w, cy)} C${pts(cx + s * w, cy + h * 1.1, cx + s * w * 0.5, cy + h * 1.5, cx, cy)} Z`;
  const tail = (s: number): string =>
    `M${pts(cx, cy)} L${pts(cx + s * w * 0.62, cy + h * 2.3)} L${pts(cx + s * w * 0.2, cy + h * 2)} Z`;
  return [
    ...(tails
      ? shape(tail(-1) + " " + tail(1), dark, {
          stroke: { color: dark, width: r1(width * 0.05) },
        })
      : []),
    ...shape(loop(-1) + " " + loop(1), fill, {
      stroke: { color: fill, width: r1(width * 0.05) },
    }),
    ...box(cx - w * 0.2, cy - h * 0.62, w * 0.4, h * 1.24, w * 0.14, dark),
  ];
}
