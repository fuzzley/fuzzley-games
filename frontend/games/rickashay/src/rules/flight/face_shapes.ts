// Builds each brick's and field's faces from the shapes standing in its cells:
// a brick shows a face only toward a cell that leaves that side of it open, so
// bricks side by side make one face, and a brick against a side wall or under
// the ceiling shows none toward it. Where two of its open faces meet, and
// nothing else reaches the corner between them, a 45° face cuts it, joining
// their flats' ends, so the faces close round every clump of bricks and leave
// a fuzzball's middle no way in. A ramp's long face, and each of a gem's four,
// stands off its line by STAND_OFF, a radius out, and its points are cut
// square by short flats. A hatch is a bar along its cell's top and nothing
// under it, so the bricks about it are faced as if it weren't there (C7). A
// portal is air but for its eye, the half-unit square at the middle of its
// cell, and all air while its twin waits over the ceiling (C6).

import { COLUMNS, RADIUS } from "@fz/brick-wall/rules/field";
import {
  CEILINGWARD,
  CEILINGWARD_LEFT,
  CEILINGWARD_RIGHT,
  type FieldFace,
  FLOORWARD,
  FLOORWARD_LEFT,
  FLOORWARD_RIGHT,
  LEFT,
  RIGHT,
  brickAt,
  cellOf,
  fieldRowOf,
} from "@fz/brick-wall/rules/grid";
import { type Brick, type Wall, kindOf } from "../catalog/kinds";
import { STAND_OFF } from "../tuning";
import { faceOrder } from "./face_hits";
import type { BrickFace, BrickOwner, Face, FaceOwner, Facing } from "./faces";

/** How long the short flat is that cuts a ramp's or a gem's point square, from the point's side of its cell to its long face. */
const TIP = STAND_OFF - RADIUS;

/**
 * The shapes a field cell's brick takes, as its faces and those beside it
 * are built: none, the box of its cell, the side walls and the ceiling
 * beyond the field, which fill every side of their cells, a ramp by the
 * corner of its cell its right angle sits in, a gem, a hatch, which is
 * only a bar along its cell's top, and a portal whose twin is in play,
 * which is only its eye.
 */
export const SHAPE = {
  air: 0,
  box: 1,
  beyond: 2,
  /** A ramp whose right angle sits in its cell's floorward left corner, `L`. */
  rampFloorwardLeft: 3,
  /** A ramp whose right angle sits in its cell's floorward right corner, `J`. */
  rampFloorwardRight: 4,
  /** A ramp whose right angle sits in its cell's ceilingward left corner, `F`. */
  rampCeilingwardLeft: 5,
  /** A ramp whose right angle sits in its cell's ceilingward right corner, `7`. */
  rampCeilingwardRight: 6,
  gem: 7,
  hatch: 8,
  portal: 9,
} as const;

/** A field cell's shape, one of {@link SHAPE}'s. */
export type Shape = (typeof SHAPE)[keyof typeof SHAPE];

/** The sides of its cell each shape fills from end to end, as `FieldFace` bits: a brick beside it shows no face toward one it fills. */
const FILLS: Readonly<Record<Shape, number>> = {
  [SHAPE.air]: 0,
  [SHAPE.box]: FLOORWARD | CEILINGWARD | LEFT | RIGHT,
  [SHAPE.beyond]: FLOORWARD | CEILINGWARD | LEFT | RIGHT,
  [SHAPE.rampFloorwardLeft]: FLOORWARD | LEFT,
  [SHAPE.rampFloorwardRight]: FLOORWARD | RIGHT,
  [SHAPE.rampCeilingwardLeft]: CEILINGWARD | LEFT,
  [SHAPE.rampCeilingwardRight]: CEILINGWARD | RIGHT,
  [SHAPE.gem]: 0,
  // A hatch fills no side of its cell for a brick beside it, but joins a
  // hatch beside it into one bar (hatchFaces()).
  [SHAPE.hatch]: 0,
  [SHAPE.portal]: 0,
};

/** The corners of its cell each shape reaches, as `rules/grid`'s corner bits: no corner beside one it reaches is cut. */
const REACHES: Readonly<Record<Shape, number>> = {
  [SHAPE.air]: 0,
  [SHAPE.box]:
    FLOORWARD_LEFT | FLOORWARD_RIGHT | CEILINGWARD_LEFT | CEILINGWARD_RIGHT,
  [SHAPE.beyond]:
    FLOORWARD_LEFT | FLOORWARD_RIGHT | CEILINGWARD_LEFT | CEILINGWARD_RIGHT,
  // A ramp reaches every corner of its cell but the one across from its
  // right angle.
  [SHAPE.rampFloorwardLeft]:
    FLOORWARD_LEFT | FLOORWARD_RIGHT | CEILINGWARD_LEFT,
  [SHAPE.rampFloorwardRight]:
    FLOORWARD_LEFT | FLOORWARD_RIGHT | CEILINGWARD_RIGHT,
  [SHAPE.rampCeilingwardLeft]:
    FLOORWARD_LEFT | CEILINGWARD_LEFT | CEILINGWARD_RIGHT,
  [SHAPE.rampCeilingwardRight]:
    FLOORWARD_RIGHT | CEILINGWARD_LEFT | CEILINGWARD_RIGHT,
  [SHAPE.gem]: 0,
  [SHAPE.hatch]: 0,
  [SHAPE.portal]: 0,
};

/** Each side of a cell's opposite: the side of the cell beside it that faces it. */
const OPPOSITE: Readonly<Record<FieldFace, FieldFace>> = {
  [FLOORWARD]: CEILINGWARD,
  [CEILINGWARD]: FLOORWARD,
  [LEFT]: RIGHT,
  [RIGHT]: LEFT,
};

/** Describes what stands in a field's cells, from which their faces are built. */
export interface FieldShapes {
  /** How many rows the field is deep. */
  readonly depth: number;
  /** The field row the wall's lowest row stands in, so a face names its brick's wall cell. */
  readonly lowestRow: number;
  /** Each field cell's shape, by field cell, row × 9 + column. */
  readonly shapes: Uint8Array;
}

/**
 * Returns what stands in each cell of a field of a depth, from the wall's
 * bricks in play: a portal's cell is air while its twin waits over the
 * ceiling.
 */
export function fieldShapes(wall: Wall, depth: number): FieldShapes {
  const shapes = new Uint8Array(COLUMNS * depth);
  for (let row = 0; row < depth; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const brick = brickAt(wall, depth, column, row);
      if (brick !== null) {
        shapes[row * COLUMNS + column] = shapeOf(brick, wall, depth);
      }
    }
  }
  return { depth, lowestRow: wall.lowestRow, shapes };
}

/**
 * Returns the shape a brick's kind gives it: a ramp's, by the corner its
 * plates name, where its kind slants; a gem's, where it is faceted; a
 * hatch's where it holds; a portal's where it teleports, or air while its
 * twin waits over the ceiling of a field of a depth; and a box where none
 * of its traits shapes it.
 */
function shapeOf(brick: Brick, wall: Wall, depth: number): Shape {
  for (const trait of kindOf(brick.kind).traits) {
    switch (trait.kind) {
      case "slants":
        return rampOf(brick.plates);
      case "faceted":
        return SHAPE.gem;
      case "holds":
        return SHAPE.hatch;
      case "teleports":
        return brick.twin !== null && fieldRowOf(wall, brick.twin) < depth
          ? SHAPE.portal
          : SHAPE.air;
      case "never":
      case "springs":
      case "plated":
      case "regrows":
      case "bolted":
        break;
    }
  }
  return SHAPE.box;
}

/** Returns the ramp whose right angle sits in the corner its plates name: the two faces of its cell its short sides lie along. */
function rampOf(plates: number): Shape {
  if ((plates & CEILINGWARD) !== 0) {
    return (plates & RIGHT) !== 0
      ? SHAPE.rampCeilingwardRight
      : SHAPE.rampCeilingwardLeft;
  }
  return (plates & RIGHT) !== 0
    ? SHAPE.rampFloorwardRight
    : SHAPE.rampFloorwardLeft;
}

/**
 * Returns the shape in a cell, which may lie off the field: beyond a side
 * wall, or over the ceiling, the field's edge fills it; under the floor
 * nothing stands.
 */
function shapeAt(
  { depth, shapes }: FieldShapes,
  column: number,
  row: number,
): Shape {
  if (column < 0 || column >= COLUMNS || row >= depth) {
    return SHAPE.beyond;
  }
  return row < 0 ? SHAPE.air : (shapes[row * COLUMNS + column] as Shape);
}

/** Returns whether a side of a field cell is open: the cell beside it leaves its side toward it unfilled. */
function isOpen(
  field: FieldShapes,
  column: number,
  row: number,
  side: FieldFace,
): boolean {
  const beside = shapeAt(
    field,
    column + (side === LEFT ? -1 : side === RIGHT ? 1 : 0),
    row + (side === FLOORWARD ? -1 : side === CEILINGWARD ? 1 : 0),
  );
  return (FILLS[beside] & OPPOSITE[side]) === 0;
}

/**
 * Returns whether a corner of a field cell, at a point where four cells
 * meet, is free: no shape in the three other cells reaches it.
 */
function isFree(
  field: FieldShapes,
  column: number,
  row: number,
  x: number,
  y: number,
): boolean {
  return !(
    reaches(field, column, row, x - 1, y - 1, CEILINGWARD_RIGHT) ||
    reaches(field, column, row, x, y - 1, CEILINGWARD_LEFT) ||
    reaches(field, column, row, x - 1, y, FLOORWARD_RIGHT) ||
    reaches(field, column, row, x, y, FLOORWARD_LEFT)
  );
}

/** Returns whether the shape in a cell, unless it is the brick's own, reaches one of that cell's corners. */
function reaches(
  field: FieldShapes,
  column: number,
  row: number,
  otherColumn: number,
  otherRow: number,
  corner: number,
): boolean {
  const other = otherColumn !== column || otherRow !== row;
  return (
    other && (REACHES[shapeAt(field, otherColumn, otherRow)] & corner) !== 0
  );
}

/** Returns a flat across the field, along the y of `line`, from x `from` to `to`. */
function across(
  line: number,
  from: number,
  to: number,
  facing: Facing,
  owner: FaceOwner,
): BrickFace {
  return { kind: "flat", along: "across", line, from, to, facing, owner };
}

/** Returns a flat up the field, along the x of `line`, from y `from` to `to`. */
function up(
  line: number,
  from: number,
  to: number,
  facing: Facing,
  owner: FaceOwner,
): BrickFace {
  return { kind: "flat", along: "up", line, from, to, facing, owner };
}

/**
 * Returns the cut across a free corner, at a point, of a brick that looks
 * out from it across and up as the signs say: a 45° face joining its two
 * flats' ends, a radius out along each.
 */
function cut(
  x: number,
  y: number,
  facingX: Facing,
  facingY: Facing,
  owner: BrickOwner,
): BrickFace {
  const end = x + facingX * RADIUS;
  return {
    kind: "slant",
    facingX,
    facingY,
    // The line through (x, y + facingY × RADIUS) and (end, y).
    c: x + facingX * facingY * y + facingX * RADIUS,
    from: Math.min(x, end),
    to: Math.max(x, end),
    long: false,
    owner,
  };
}

/**
 * Returns the faces the brick in a field cell shows, owned by its wall
 * cell, as its shape and those about it give them. A cell with no brick
 * shows none.
 */
export function brickFaces(
  field: FieldShapes,
  column: number,
  row: number,
): BrickFace[] {
  const shape = shapeAt(field, column, row);
  if (shape === SHAPE.air || shape === SHAPE.beyond) {
    return [];
  }
  const owner: BrickOwner = {
    kind: "brick",
    cell: cellOf(column, row - field.lowestRow),
  };
  switch (shape) {
    case SHAPE.box:
      return boxFaces(field, column, row, owner);
    case SHAPE.rampFloorwardLeft:
    case SHAPE.rampFloorwardRight:
    case SHAPE.rampCeilingwardLeft:
    case SHAPE.rampCeilingwardRight:
      return rampFaces(field, column, row, shape, owner);
    case SHAPE.gem:
      return gemFaces(column, row, owner);
    case SHAPE.hatch:
      return hatchFaces(field, column, row, owner);
    case SHAPE.portal:
      return [{ kind: "eye", x: column + 0.5, y: row + 0.5, owner }];
  }
}

/**
 * Returns a hatch's faces: its bar, a flat across the top of its cell a
 * radius up, where nothing stands on it, met only coming down, and a cut
 * across each end where nothing stands beside it. A hatch beside it is one
 * bar with it, so that end is not cut.
 */
function hatchFaces(
  field: FieldShapes,
  column: number,
  row: number,
  owner: BrickOwner,
): BrickFace[] {
  if (!isOpen(field, column, row, CEILINGWARD)) {
    return [];
  }
  const faces: BrickFace[] = [
    {
      kind: "bar",
      line: row + 1 + RADIUS,
      from: column,
      to: column + 1,
      owner,
    },
  ];
  for (const [side, x, facingX] of [
    [LEFT, column, -1],
    [RIGHT, column + 1, 1],
  ] as const) {
    if (
      shapeAt(field, column + facingX, row) !== SHAPE.hatch &&
      isOpen(field, column, row, side) &&
      isFree(field, column, row, x, row + 1)
    ) {
      faces.push(cut(x, row + 1, facingX, 1, owner));
    }
  }
  return faces;
}

/**
 * Returns a box's faces: a flat a radius out from each of its open sides,
 * and a cut across each free corner between two of them.
 */
function boxFaces(
  field: FieldShapes,
  column: number,
  row: number,
  owner: BrickOwner,
): BrickFace[] {
  const floorward = isOpen(field, column, row, FLOORWARD);
  const ceilingward = isOpen(field, column, row, CEILINGWARD);
  const left = isOpen(field, column, row, LEFT);
  const right = isOpen(field, column, row, RIGHT);
  const faces: BrickFace[] = [];
  if (floorward) {
    faces.push(across(row - RADIUS, column, column + 1, -1, owner));
  }
  if (ceilingward) {
    faces.push(across(row + 1 + RADIUS, column, column + 1, 1, owner));
  }
  if (left) {
    faces.push(up(column - RADIUS, row, row + 1, -1, owner));
  }
  if (right) {
    faces.push(up(column + 1 + RADIUS, row, row + 1, 1, owner));
  }
  for (const [x, y, facingX, facingY, open] of [
    [column, row, -1, -1, floorward && left],
    [column + 1, row, 1, -1, floorward && right],
    [column, row + 1, -1, 1, ceilingward && left],
    [column + 1, row + 1, 1, 1, ceilingward && right],
  ] as const) {
    if (open && isFree(field, column, row, x, y)) {
      faces.push(cut(x, y, facingX, facingY, owner));
    }
  }
  return faces;
}

/**
 * Returns a ramp's faces: a flat a radius out from each of its two short
 * sides that is open, and a cut across their corner where it is free; a
 * short flat cutting each of its points square where the side of its cell
 * the point touches is open, and a cut where it meets the short side's
 * flat; and its long face, a radius out from its long side, facing away
 * from its right angle.
 */
function rampFaces(
  field: FieldShapes,
  column: number,
  row: number,
  shape: Shape,
  owner: BrickOwner,
): BrickFace[] {
  const right =
    shape === SHAPE.rampFloorwardRight || shape === SHAPE.rampCeilingwardRight;
  const top =
    shape === SHAPE.rampCeilingwardLeft || shape === SHAPE.rampCeilingwardRight;
  // Its right angle, at (x, y); the way its short sides run from there,
  // which is the way its long face looks; and the other way, which their
  // flats look.
  const x = right ? column + 1 : column;
  const y = top ? row + 1 : row;
  const sx: Facing = right ? -1 : 1;
  const sy: Facing = top ? -1 : 1;
  const backX: Facing = right ? 1 : -1;
  const backY: Facing = top ? 1 : -1;
  const legAcross = isOpen(field, column, row, top ? CEILINGWARD : FLOORWARD);
  const legUp = isOpen(field, column, row, right ? RIGHT : LEFT);
  const faces: BrickFace[] = [];
  if (legAcross) {
    faces.push(across(y - sy * RADIUS, column, column + 1, backY, owner));
  }
  if (legUp) {
    faces.push(up(x - sx * RADIUS, row, row + 1, backX, owner));
  }
  if (legAcross && legUp && isFree(field, column, row, x, y)) {
    faces.push(cut(x, y, backX, backY, owner));
  }
  // The point at the end of the short side across, and at the end of the
  // one up.
  if (isOpen(field, column, row, right ? LEFT : RIGHT)) {
    const end = y + sy * TIP;
    faces.push(
      up(x + sx + sx * RADIUS, Math.min(y, end), Math.max(y, end), sx, owner),
    );
    if (legAcross && isFree(field, column, row, x + sx, y)) {
      faces.push(cut(x + sx, y, sx, backY, owner));
    }
  }
  if (isOpen(field, column, row, top ? FLOORWARD : CEILINGWARD)) {
    const end = x + sx * TIP;
    faces.push(
      across(
        y + sy + sy * RADIUS,
        Math.min(x, end),
        Math.max(x, end),
        sy,
        owner,
      ),
    );
    if (legUp && isFree(field, column, row, x, y + sy)) {
      faces.push(cut(x, y + sy, backX, sy, owner));
    }
  }
  // sx × x + sy × y = 1 along its long side, STAND_OFF further out.
  faces.push(
    longFace(
      sx,
      sy,
      x + sx * sy * y + sx * (1 + STAND_OFF),
      x + sx * TIP,
      x + sx * (1 + RADIUS),
      owner,
    ),
  );
  return faces;
}

/**
 * Returns a gem's faces: its four long faces, each a radius out from a side
 * of the square it stands as on its point, and a short flat cutting each
 * of its four points square, a radius out from the side of its cell the
 * point touches.
 */
function gemFaces(column: number, row: number, owner: BrickOwner): BrickFace[] {
  const middleX = column + 0.5;
  const middleY = row + 0.5;
  const faces: BrickFace[] = [];
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    // sx × x + sy × y = 0.5 about its middle along each side, STAND_OFF
    // further out.
    faces.push(
      longFace(
        sx,
        sy,
        middleX + sx * sy * middleY + sx * (0.5 + STAND_OFF),
        middleX + sx * TIP,
        middleX + sx * (0.5 + RADIUS),
        owner,
      ),
    );
  }
  faces.push(
    across(row - RADIUS, middleX - TIP, middleX + TIP, -1, owner),
    across(row + 1 + RADIUS, middleX - TIP, middleX + TIP, 1, owner),
    up(column - RADIUS, middleY - TIP, middleY + TIP, -1, owner),
    up(column + 1 + RADIUS, middleY - TIP, middleY + TIP, 1, owner),
  );
  return faces;
}

/** Returns a long 45° face, a ramp's or a gem's, its line's c given, spanning the x between two ends. */
function longFace(
  facingX: Facing,
  facingY: Facing,
  c: number,
  end: number,
  otherEnd: number,
  owner: BrickOwner,
): BrickFace {
  return {
    kind: "slant",
    facingX,
    facingY,
    c,
    from: Math.min(end, otherEnd),
    to: Math.max(end, otherEnd),
    long: true,
    owner,
  };
}

/**
 * Returns the faces that bound a field of a depth: the side walls' and the
 * ceiling's flats, a radius in from each, and the floor.
 */
export function boundsOf(depth: number): readonly Face[] {
  return [
    up(RADIUS, 0, depth, 1, { kind: "wall", side: "left" }),
    up(COLUMNS - RADIUS, 0, depth, -1, { kind: "wall", side: "right" }),
    across(depth - RADIUS, 0, COLUMNS, -1, { kind: "ceiling" }),
    { kind: "floor" },
  ];
}

/**
 * Returns every face of a field, built afresh from what stands in its
 * cells, listed as {@link faceOrder} lists them: the side walls', the
 * ceiling's and the floor's, then each brick's.
 */
export function facesOf(field: FieldShapes): Face[] {
  const { depth } = field;
  const faces: Face[] = [...boundsOf(depth)];
  for (let row = 0; row < depth; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      faces.push(...brickFaces(field, column, row));
    }
  }
  return faces.sort((a, b) => faceOrder(a) - faceOrder(b));
}
