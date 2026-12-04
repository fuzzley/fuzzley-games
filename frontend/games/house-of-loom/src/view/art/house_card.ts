// The house card's cutaway, as the design's sketch/room/screen.mjs draws
// it, its drawCard()'s house and its doorSvg() ported line for line on the
// kit: a Coral roof over the top floor's two rooms with its chimney, the
// walls about the two floors below it, and the front door, the picture of
// the tile requests and guests arrive at, drawn as a room is, 400 units a
// side about its middle. A shape the sketch fills and strokes at once is
// filled and then outlined. The card's words, its tiles' frames and the
// stars on the door's mat are the shell's.

import type { Area } from "@fz/phaser/shapes";
import type { ArtPalette } from "./art_palette";
import {
  type Art,
  box,
  disc,
  mix,
  ovalPath,
  r1,
  roundBoxPath,
  shape,
  stitch,
  stroke,
} from "./kit";

/** Describes where the house card lays its tiles, in its own units: the left edge and the top of the top floor's tiles, a tile's side, and the gap between two side by side. */
export interface CutawayPlace {
  readonly left: number;
  readonly top: number;
  readonly size: number;
  readonly gap: number;
}

/** How the house card lays its floors out beyond its tiles' side and gap, as the design's sketch does. */
export const FLOORS = {
  /** How tall the line of a tile's name under it is, on the floors below the top one. */
  nameLine: 24,
  /** How far below the top floor's tiles the next floor's start. */
  attic: 32,
} as const;

/** Returns the top of each floor's tiles, the top floor's first, as the walls and the roof are drawn about them. */
export function floorTops(
  place: CutawayPlace,
): readonly [top: number, middle: number, bottom: number] {
  const { top, size } = place;
  const middle = top + size + FLOORS.attic;
  return [top, middle, middle + size + FLOORS.nameLine];
}

/**
 * Returns the cutaway about the house card's tiles, in the card's units:
 * the chimney, the roof over the top floor, its eaves reaching past the
 * walls, and the walls about the floors below it, edged in the palette's
 * edge color.
 */
export function cutaway(p: ArtPalette, place: CutawayPlace): Art {
  const { left, top, size, gap } = place;
  const rowH = size + FLOORS.nameLine;
  const right = left + 3 * size + 2 * gap;
  const mid = (left + right) / 2;
  const eave = top + size + 6;
  const roof = p.dyes.coral;
  return [
    ...box(right - size * 0.5, top - 30, 20, 44, 3, roof.dark),
    ...shape(
      `M${r1(left - 14)} ${r1(eave)}L${r1(mid - size - gap / 2 - 10)} ${r1(top - 10)}L${r1(mid)} ${r1(top - 34)}L${r1(mid + size + gap / 2 + 10)} ${r1(top - 10)}L${r1(right + 14)} ${r1(eave)}Z`,
      roof.main,
      { stroke: { color: roof.dark, width: 3 } },
    ),
    ...box(left - 8, eave, right - left + 16, 2 * rowH + 32, 10, p.well),
    ...stroke(
      roundBoxPath(left - 8, eave, right - left + 16, 2 * rowH + 32, 10),
      p.edge,
      1.5,
    ),
  ];
}

/** Where the door's mat lies in its picture, for the shell to show the stars a game has earned on it. */
export const DOOR_MAT = {
  x: -96,
  y: 130,
  width: 192,
  height: 44,
} as const satisfies Area;

/** Describes the front door's parts, each 400 units a side about its middle: the door in its frame, the bell's hook and body, the bell's clapper, and the mat. */
export interface DoorParts {
  readonly door: Art;
  readonly bell: Art;
  readonly clapper: Art;
  readonly mat: Art;
}

/** The point the front door's bell turns about as it rings, its crown, where its hook meets it, in the door's units. */
export const BELL_PIVOT = { x: 150, y: -112 } as const;

/**
 * Returns the front door's parts: a Teal door with a round window in its
 * frame and a Gold knob, a Gold bell on its hook, the bell's clapper, and a
 * Coral mat stitched round.
 */
export function doorParts(p: ArtPalette): DoorParts {
  const door = p.dyes.teal;
  const brass = p.dyes.gold;
  const mat = p.dyes.coral;
  const { x, y, width, height } = DOOR_MAT;
  return {
    door: [
      ...box(-200, -200, 400, 400, 0, mix(p.well, p.raised, 0.5)),
      ...box(-200, 120, 400, 80, 0, mix(p.well, p.page, 0.6)),
      ...box(-92, -150, 184, 276, 14, door.dark),
      ...shape("M-80 120V-70A80 80 0 0 1 80 -70V120Z", door.main, {
        stroke: { color: door.dark, width: 5 },
      }),
      ...disc(0, -74, 34, mix(p.page, door.light, 0.35)),
      ...stroke(ovalPath(0, -74, 34, 34), door.dark, 5),
      ...stroke("M0 -108V-40M-34 -74H34", door.dark, 4),
      ...disc(52, 26, 10, brass.main),
      ...stroke(ovalPath(52, 26, 10, 10), brass.dark, 3),
    ],
    bell: [
      ...stroke("M132 -112q0 -22 18 -22", brass.dark, 5),
      ...shape("M126 -66q0 -44 24 -44q24 0 24 44l8 14h-64Z", brass.main, {
        stroke: { color: brass.dark, width: 3 },
      }),
    ],
    clapper: disc(150, -46, 7, brass.dark),
    mat: [
      ...box(x, y, width, height, 10, mat.main),
      ...stitch(roundBoxPath(x, y, width, height, 10), mat.dark, 4, "2 9"),
    ],
  };
}

/** Returns the front door whole, 400 units a side about its middle as a room is, its parts in the order the sketch draws them. */
export function frontDoor(p: ArtPalette): Art {
  const { door, bell, clapper, mat } = doorParts(p);
  return [...door, ...bell, ...clapper, ...mat];
}
