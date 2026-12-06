// The area a drawing's paint commands may cover, in its own units, so a
// part is painted into a texture just large enough to hold it: each path
// by the points its outline and curves are drawn through, past them by
// half its stroke, each arc by the whole ellipse it lies on, each group
// through its transform and inside its clip.

import { isKeyOf, itemAt } from "@fz/core/records";
import {
  type Area,
  type Matrix,
  type PaintCommand,
  extentOf,
} from "@fz/phaser/shapes";

/** Describes how far a drawing reaches each way, written as it is measured. */
interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The matrix that leaves every point where it is. */
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** A command letter of SVG's path data, or a number, each a token of a `d`. */
const TOKEN = /[MLHVCSQTAZ]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/gi;

/** How many numbers each of SVG's path commands takes, by its letter. */
const ARITY = {
  m: 2,
  l: 2,
  t: 2,
  h: 1,
  v: 1,
  c: 6,
  s: 4,
  q: 4,
  a: 7,
  z: 0,
} as const satisfies Readonly<Record<string, number>>;

/** One of SVG's path commands, by its letter in lower case. */
type Command = keyof typeof ARITY;

/**
 * Returns the area a drawing's commands may cover, in its own units: a box
 * round all they paint, or larger, never smaller, or null where they paint
 * nothing.
 */
export function paintedArea(commands: readonly PaintCommand[]): Area | null {
  const edges = nothing();
  reachAll(commands, IDENTITY, edges);
  return edges.left > edges.right
    ? null
    : {
        x: edges.left,
        y: edges.top,
        width: edges.right - edges.left,
        height: edges.bottom - edges.top,
      };
}

/** Returns edges that reach nowhere, which any point widens. */
function nothing(): Edges {
  return {
    left: Number.POSITIVE_INFINITY,
    top: Number.POSITIVE_INFINITY,
    right: Number.NEGATIVE_INFINITY,
    bottom: Number.NEGATIVE_INFINITY,
  };
}

/** Widens edges to reach what each of some commands paints, moved by a matrix. */
function reachAll(
  commands: readonly PaintCommand[],
  matrix: Matrix,
  into: Edges,
): void {
  for (const command of commands) {
    reach(command, matrix, into);
  }
}

/** Widens edges to reach what a command paints, moved by a matrix. */
function reach(command: PaintCommand, matrix: Matrix, into: Edges): void {
  switch (command.kind) {
    case "group": {
      const inner = times(matrix, command.transform);
      const { clip } = command;
      if (clip === undefined) {
        reachAll(command.commands, inner, into);
        return;
      }
      const painted = nothing();
      reachAll(command.commands, inner, painted);
      const clipped = nothing();
      reachPath(clip.d, 0, inner, clipped);
      reachBox(
        Math.max(painted.left, clipped.left),
        Math.max(painted.top, clipped.top),
        Math.min(painted.right, clipped.right),
        Math.min(painted.bottom, clipped.bottom),
        IDENTITY,
        into,
      );
      return;
    }
    case "path":
      reachPath(command.d, (command.stroke?.width ?? 0) / 2, matrix, into);
      return;
    case "wash": {
      const radius = Math.max(command.radiusX, command.radiusY);
      reachBox(
        command.x - radius,
        command.y - radius,
        command.x + radius,
        command.y + radius,
        matrix,
        into,
      );
      return;
    }
    default: {
      const { x, y, width, height } = extentOf(command);
      reachBox(x, y, x + width, y + height, matrix, into);
    }
  }
}

/** Widens edges to reach a box's four corners moved by a matrix, where the box holds anything. */
function reachBox(
  left: number,
  top: number,
  right: number,
  bottom: number,
  matrix: Matrix,
  into: Edges,
): void {
  if (left > right || top > bottom) return;
  reachPoint(left, top, matrix, into);
  reachPoint(right, top, matrix, into);
  reachPoint(left, bottom, matrix, into);
  reachPoint(right, bottom, matrix, into);
}

/** Widens edges to reach a point moved by a matrix. */
function reachPoint(x: number, y: number, matrix: Matrix, into: Edges): void {
  const [a, b, c, d, e, f] = matrix;
  const across = a * x + c * y + e;
  const down = b * x + d * y + f;
  into.left = Math.min(into.left, across);
  into.top = Math.min(into.top, down);
  into.right = Math.max(into.right, across);
  into.bottom = Math.max(into.bottom, down);
}

/**
 * Widens edges to reach a path's points, each as far past as a stroke's
 * half width, moved by a matrix: every point its outline is drawn through,
 * every control point of its curves, a smooth curve's reflected one among
 * them, and the whole ellipse of each arc.
 */
function reachPath(d: string, half: number, matrix: Matrix, into: Edges): void {
  const tokens = d.match(TOKEN) ?? [];
  const local = nothing();
  const point = (px: number, py: number): void => {
    local.left = Math.min(local.left, px - half);
    local.top = Math.min(local.top, py - half);
    local.right = Math.max(local.right, px + half);
    local.bottom = Math.max(local.bottom, py + half);
  };
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let command: Command = "m";
  let relative = false;
  // The last command, and the last control point of a curve, which a
  // smooth curve after it reflects for its first.
  let before: Command = "m";
  let controlX = 0;
  let controlY = 0;
  let at = 0;
  while (at < tokens.length) {
    const token = itemAt(tokens, at);
    const lower = token.toLowerCase();
    const named = isKeyOf(lower, ARITY);
    if (named) {
      command = lower;
      relative = token === lower;
      at++;
    }
    const count = ARITY[command];
    if (count === 0) {
      if (named) {
        x = startX;
        y = startY;
      } else {
        // A number no command takes, which SVG ignores.
        at++;
      }
      before = command;
      continue;
    }
    if (at + count > tokens.length) break;
    const offsetX = relative ? x : 0;
    const offsetY = relative ? y : 0;
    const across = (index: number): number =>
      Number(itemAt(tokens, at + index)) + offsetX;
    const down = (index: number): number =>
      Number(itemAt(tokens, at + index)) + offsetY;
    const smooth =
      (command === "s" && (before === "c" || before === "s")) ||
      (command === "t" && (before === "q" || before === "t"));
    const reflectedX = smooth ? 2 * x - controlX : x;
    const reflectedY = smooth ? 2 * y - controlY : y;
    if (smooth) point(reflectedX, reflectedY);
    switch (command) {
      case "h":
        x = across(0);
        break;
      case "v":
        y = down(0);
        break;
      case "a":
        reachArc(
          { x, y },
          { x: across(5), y: down(6) },
          {
            rx: Number(itemAt(tokens, at)),
            ry: Number(itemAt(tokens, at + 1)),
            turn: Number(itemAt(tokens, at + 2)),
            large: Number(itemAt(tokens, at + 3)) !== 0,
            sweep: Number(itemAt(tokens, at + 4)) !== 0,
          },
          half,
          local,
        );
        x = across(5);
        y = down(6);
        break;
      default:
        for (let index = 0; index < count; index += 2) {
          point(across(index), down(index + 1));
        }
        controlX = command === "t" ? reflectedX : across(count === 6 ? 2 : 0);
        controlY = command === "t" ? reflectedY : down(count === 6 ? 3 : 1);
        x = across(count - 2);
        y = down(count - 1);
    }
    point(x, y);
    at += count;
    before = command;
    if (command === "m") {
      startX = x;
      startY = y;
      // Further pairs after a move are lines, as SVG reads them.
      command = "l";
    }
  }
  reachBox(local.left, local.top, local.right, local.bottom, matrix, into);
}

/** Describes an arc of SVG's: its radii, the degrees its ellipse is turned, and which of the four arcs between its ends it takes. */
interface Arc {
  readonly rx: number;
  readonly ry: number;
  readonly turn: number;
  readonly large: boolean;
  readonly sweep: boolean;
}

/**
 * Widens edges to reach the whole ellipse an arc of SVG's lies on, from one
 * point to another, its radii grown as SVG grows them where they can't
 * reach, as far past as a stroke's half width.
 */
function reachArc(
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number },
  arc: Arc,
  half: number,
  into: Edges,
): void {
  const grow = (px: number, py: number): void => {
    into.left = Math.min(into.left, px);
    into.top = Math.min(into.top, py);
    into.right = Math.max(into.right, px);
    into.bottom = Math.max(into.bottom, py);
  };
  let rx = Math.abs(arc.rx);
  let ry = Math.abs(arc.ry);
  // SVG draws an arc of no radius as a line, and one back to where it
  // started as nothing, and the path reaches both its ends already.
  if (rx === 0 || ry === 0 || (from.x === to.x && from.y === to.y)) return;
  const phi = (arc.turn * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const halfX = (from.x - to.x) / 2;
  const halfY = (from.y - to.y) / 2;
  const x1 = cos * halfX + sin * halfY;
  const y1 = -sin * halfX + cos * halfY;
  const lambda = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const numerator = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const denominator = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const root =
    (arc.large === arc.sweep ? -1 : 1) *
    Math.sqrt(Math.max(0, numerator) / denominator);
  const cx1 = (root * rx * y1) / ry;
  const cy1 = (-root * ry * x1) / rx;
  const cx = cos * cx1 - sin * cy1 + (from.x + to.x) / 2;
  const cy = sin * cx1 + cos * cy1 + (from.y + to.y) / 2;
  const across = Math.hypot(rx * cos, ry * sin) + half;
  const down = Math.hypot(rx * sin, ry * cos) + half;
  grow(cx - across, cy - down);
  grow(cx + across, cy + down);
}

/** Returns the matrix that takes a point through one matrix, then through another before it. */
function times(outer: Matrix, inner: Matrix): Matrix {
  const [a, b, c, d, e, f] = outer;
  const [a2, b2, c2, d2, e2, f2] = inner;
  return [
    a * a2 + c * b2,
    b * a2 + d * b2,
    a * c2 + c * d2,
    b * c2 + d * d2,
    a * e2 + c * f2 + e,
    b * e2 + d * f2 + f,
  ];
}
