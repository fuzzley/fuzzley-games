// Paths and groups kept in SVG's own words, so art drawn as SVG is painted
// on a canvas, and written back by `svgOf()`, from the same commands.

import type {
  Clip,
  GroupCommand,
  Matrix,
  PaintCommand,
  PathCommand,
  PathFill,
  PathStroke,
} from "./shapes";

/** Says how a path is filled and stroked, and how much of it shows. */
export interface PathStyle {
  /** Its fill, or none. */
  readonly fill?: PathFill;
  /** Its stroke, or none. */
  readonly stroke?: PathStroke;
  /** Its alpha, a share from 0, unseen, to 1, opaque, as it is where it gives none. */
  readonly alpha?: number;
}

/** Says how a group's commands are laid down: moved, clipped and at an alpha. */
export interface GroupStyle {
  /**
   * Its transform, as SVG's `transform` writes it: `translate()`,
   * `rotate()` and `scale()` in turn, each taking a point to the space of
   * the one before it, or none, as a blank one is.
   */
  readonly transform?: string;
  /** The path it is clipped to, in its space after its transform, or none. */
  readonly clip?: Clip;
  /** Its alpha as a whole, a share from 0, unseen, to 1, opaque, as it is where it gives none. */
  readonly alpha?: number;
}

/**
 * Returns a path of a `d` as SVG writes it, filled, stroked or both, at an
 * alpha.
 *
 * A stroke with no width is left out, as SVG draws none, and a dash whose
 * dashes and gaps come to nothing, as SVG draws that one solid.
 *
 * @throws {RangeError} Where the `d` holds a command SVG lacks, or anything
 *   but SVG's commands and numbers.
 */
export function path(d: string, style: PathStyle): PathCommand {
  checkPathData(d);
  const { fill, stroke, alpha } = style;
  return {
    kind: "path",
    d,
    ...(fill === undefined ? {} : { fill }),
    ...(stroke === undefined || stroke.width <= 0
      ? {}
      : { stroke: solidUnlessDashed(stroke) }),
    ...(alpha === undefined ? {} : { alpha }),
  };
}

/**
 * Returns commands laid down as one, as SVG's `<g>` lays them: moved,
 * turned and scaled by a transform in SVG's words, kept as a matrix, inside
 * a clip, at an alpha.
 *
 * @throws {RangeError} Where its transform holds anything but SVG's
 *   `translate()`, `rotate()` and `scale()`, or its clip's `d` holds a
 *   command SVG lacks.
 */
export function group(
  commands: readonly PaintCommand[],
  style: GroupStyle,
): GroupCommand {
  const { transform, clip, alpha } = style;
  if (clip !== undefined) checkPathData(clip.d);
  return {
    kind: "group",
    commands,
    transform: transform === undefined ? IDENTITY : matrixOf(transform),
    ...(clip === undefined ? {} : { clip }),
    ...(alpha === undefined ? {} : { alpha }),
  };
}

/** The matrix that leaves every point where it is. */
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** A number as SVG's path data and transforms write one, its exponent and all. */
const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g;

/** What path data holds besides its numbers: SVG's commands, and the spaces and commas between. */
const PATH_WORDS = /[MLHVCSQTAZ\s,]/gi;

/** Throws where path data holds anything but SVG's commands, numbers, spaces and commas, naming the first. */
function checkPathData(d: string): void {
  const [unknown] = d.replace(NUMBER, " ").replace(PATH_WORDS, "");
  if (unknown !== undefined) {
    throw new RangeError(
      `The path "${d}" holds ${unknown}, which is no command of SVG's.`,
    );
  }
}

/** Returns a stroke as it is, or with its dash left out where its dashes and gaps come to nothing. */
function solidUnlessDashed(stroke: PathStroke): PathStroke {
  const { dash, ...solid } = stroke;
  const length = (dash ?? []).reduce((sum, part) => sum + part, 0);
  return length > 0 ? stroke : solid;
}

/** One step of a transform as SVG writes it, its name and what lies between its brackets, with the spaces and commas about it. */
const STEP = String.raw`[\s,]*([A-Za-z]+)\s*\(([^()]*)\)[\s,]*`;

/**
 * Returns the matrix of a transform as SVG writes it, its steps in turn,
 * each taking a point to the space of the one before it.
 */
function matrixOf(transform: string): Matrix {
  const written = transform.trim();
  const steps = new RegExp(STEP, "y");
  let matrix = IDENTITY;
  while (steps.lastIndex < written.length) {
    const at = steps.lastIndex;
    const [, name = "", within = ""] = steps.exec(written) ?? [];
    const step = stepMatrix(name, within);
    if (step === null) {
      throw new RangeError(
        `The transform "${transform}" holds ${written.slice(at)}, which is no translate(), rotate() or scale() of SVG's.`,
      );
    }
    matrix = times(matrix, step);
  }
  return matrix;
}

/**
 * Returns the matrix of one step of a transform, by its name and what lies
 * between its brackets, as SVG reads it, or null where SVG has no such
 * step: `translate(x [y])`, `rotate(degrees [x y])`, turned about a point
 * where it gives one, and `scale(x [y])`.
 */
function stepMatrix(name: string, within: string): Matrix | null {
  if (within.replace(NUMBER, " ").replace(/[\s,]/g, "") !== "") return null;
  const numbers = (within.match(NUMBER) ?? []).map(Number);
  const [first = 0, second = first, third = 0] = numbers;
  switch (`${name}(${String(numbers.length)})`) {
    case "translate(1)":
      return shiftOf(first, 0);
    case "translate(2)":
      return shiftOf(first, second);
    case "scale(1)":
    case "scale(2)":
      return [first, 0, 0, second, 0, 0];
    case "rotate(1)":
      return turnOf(first);
    case "rotate(3)":
      return times(
        times(shiftOf(second, third), turnOf(first)),
        shiftOf(-second, -third),
      );
    default:
      return null;
  }
}

/** Returns the matrix that moves a point by some distance across and down. */
function shiftOf(x: number, y: number): Matrix {
  return [1, 0, 0, 1, x, y];
}

/** Returns the matrix that turns a point about the origin by some degrees, clockwise on a screen, whose y runs down. */
function turnOf(degrees: number): Matrix {
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return [cos, sin, -sin, cos, 0, 0];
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
