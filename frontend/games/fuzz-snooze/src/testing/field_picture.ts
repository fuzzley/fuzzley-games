// A field drawn as text, for a spec to set one up on and to read one back: a
// row of 9 characters for each width of the sky, the top one first and the
// rug's last, each character a width across. What one draws has its middle in
// the middle of its character.
//
//   s y d t k   a sleeper of the flock, by the letter its plan writes it
//               with, or, on the rug, a napper
//   S Y D T K   a tumbler of that kind, falling too slowly to tell
//   o           a yawn
//   *           a spark
//   @           you, on the rug, in its middle where no picture says
//   .           nothing

import { isKeyOf, keysOf } from "@fz/core/records";
import type { FieldEvent } from "../rules/field/events";
import {
  type Field,
  layOut,
  steerField,
  stepField,
} from "../rules/field/field";
import type { Moving, Place } from "../rules/field/moving";
import { RUG_MIDDLE, SKY_HEIGHT, SKY_WIDTH } from "../rules/field/sky";
import type { Flock, Sleeper } from "../rules/flock/flock";
import { LETTERS } from "../rules/flocks/flocks";
import { KINDS, type SleeperKind } from "../rules/flocks/kinds";
import type { Speed } from "../rules/speed";
import { PINNED_TUNING, type Tuning } from "../rules/tuning";
import { STILL, type Steer } from "../rules/you/steer";

/** Says how a pictured field is played, where a spec cares. */
export interface PictureOptions {
  /** What everything random is drawn from, 1 by default. */
  readonly seed?: number;
  /** Normal by default. */
  readonly speed?: Speed;
  /** The numbers at Normal that aren't the design's. */
  readonly tuning?: Partial<Tuning>;
  /** The wave in play, the first by default. */
  readonly wave?: number;
  /** What the flock does, nothing by default: it neither sways nor sinks, and no one in it yawns or rocks. */
  readonly flock?: Partial<Omit<Flock, "columns" | "y" | "sleepers">>;
}

/** More steps than any spec plays, by which what a picture doesn't set going is put off. */
export const NEVER = 1_000_000;

/** What draws nothing. */
const EMPTY = ".";

/** Describes a character of a picture: what it draws, and where. */
interface Mark {
  readonly character: string;
  /** Its column, from 0 at the left. */
  readonly column: number;
  /** Its row, from 0 at the rug. */
  readonly row: number;
}

/**
 * Returns the field a picture draws, in play, the player having made their
 * first move, and still but for its yawns and its sparks.
 *
 * The picture may leave out the empty rows at its top. One with no one in
 * the flock, no tumbler and no word on the flock has none, and none comes.
 *
 * @throws {Error} For a row not as wide as the sky, more rows than it has, or
 *   a character that draws nothing where it is.
 */
export function fieldFrom(
  rows: readonly string[],
  options: PictureOptions = {},
): Field {
  const { seed = 1, speed = "normal", wave = 1, tuning, flock } = options;
  const field = layOut(seed, speed, { ...PINNED_TUNING, ...tuning });
  field.waiting = false;
  field.wave = wave;
  // As before the first wave's flock, which a new game lays out.
  field.nextId = 1;
  field.draws = 0;
  const marks = marksOf(rows);
  const asleep = marks.filter(isInFlock);
  for (const mark of marks) {
    if (!isInFlock(mark)) putOn(field, mark);
  }
  const hasFlock =
    asleep.length > 0 || field.tumblers.length > 0 || flock !== undefined;
  field.flock = hasFlock ? flockFrom(field, asleep, flock) : null;
  field.gap = hasFlock ? 0 : NEVER;
  return field;
}

/**
 * Returns the lowest rows of a field, as many as asked for, drawn as a
 * picture, each thing in the width its middle is in.
 *
 * @throws {Error} For a thing off the rows or in the same width as another,
 *   so a picture leaves nothing out.
 */
export function pictureOf(
  field: Field,
  rows: number = SKY_HEIGHT,
): readonly string[] {
  const picture = Array.from({ length: rows }, () =>
    Array.from({ length: SKY_WIDTH }, () => EMPTY),
  );
  const draw = ({ x, y }: Readonly<Place>, character: string): void => {
    const row = picture[rows - 1 - Math.floor(y)];
    const column = Math.floor(x);
    if (row?.[column] !== EMPTY) {
      throw new Error(
        `"${character}" has no room in the picture, at ${String(x)}, ${String(y)}.`,
      );
    }
    row[column] = character;
  };
  field.flock?.sleepers.forEach((sleeper) => {
    draw(sleeper, letterOf(sleeper.kind));
  });
  field.tumblers.forEach((tumbler) => {
    draw(tumbler, letterOf(tumbler.kind).toUpperCase());
  });
  field.yawns.forEach((yawn) => {
    draw(yawn, "o");
  });
  field.sparks.forEach((spark) => {
    draw(spark, "*");
  });
  field.rug.forEach(({ x, kind }) => {
    draw({ x, y: RUG_MIDDLE }, letterOf(kind));
  });
  draw({ x: field.you.x, y: RUG_MIDDLE }, "@");
  return picture.map((row) => row.join(""));
}

/** Plays a field on by some steps, steered alike in each, and returns what happened in them, in order. */
export function playSteps(
  field: Field,
  steps: number,
  steer: Partial<Steer> = {},
): readonly FieldEvent[] {
  const heard = field.events.latest;
  steerField(field, { ...STILL, ...steer });
  for (let step = 0; step < steps; step++) stepField(field);
  const events: FieldEvent[] = [];
  field.events.forEachSince(heard, (event) => {
    events.push({ ...event });
  });
  return events;
}

/** Returns the letter a picture and a flock's plan write a kind of sleeper with. */
export function letterOf(kind: SleeperKind): string {
  const letter = keysOf(LETTERS).find((each) => LETTERS[each] === kind);
  if (letter === undefined) throw new Error(`No letter writes a ${kind}.`);
  return letter;
}

/** Returns what each character of a picture draws, top row first and each from the left. */
function marksOf(rows: readonly string[]): readonly Mark[] {
  if (rows.length > SKY_HEIGHT) {
    throw new Error(`A picture of ${String(rows.length)} rows is too tall.`);
  }
  return rows.flatMap((characters, fromTop) => {
    if (characters.length !== SKY_WIDTH) {
      throw new Error(`"${characters}" isn't as wide as the sky.`);
    }
    const row = rows.length - 1 - fromTop;
    return Array.from(characters, (character, column) => ({
      character,
      column,
      row,
    })).filter(({ character }) => character !== EMPTY);
  });
}

/** Returns whether a mark draws a sleeper of the flock. */
function isInFlock({ character, row }: Mark): boolean {
  return row > 0 && isKeyOf(character, LETTERS);
}

/** Returns the flock some marks draw, doing what it is asked to. */
function flockFrom(
  field: Field,
  marks: readonly Mark[],
  does: PictureOptions["flock"],
): Flock {
  const lowest = Math.min(...marks.map(({ row }) => row), SKY_HEIGHT);
  return {
    name: "Pictured",
    sway: "together",
    swayWidth: 0,
    swaySteps: NEVER,
    steps: 0,
    coming: false,
    low: false,
    sinkSpeed: 0,
    tumbleIn: NEVER,
    lastIn: NEVER,
    ...does,
    columns: SKY_WIDTH,
    y: middleOf(lowest),
    sleepers: marks.map((mark) => sleeperFrom(field, mark, lowest)),
  };
}

/** Returns the sleeper of the flock a mark draws, given the row of the flock's lowest. */
function sleeperFrom(field: Field, mark: Mark, lowest: number): Sleeper {
  const kind = kindOf(mark.character);
  return {
    ...standingAt(mark),
    id: field.nextId++,
    column: mark.column,
    row: mark.row - lowest,
    kind,
    sparks: KINDS[kind].sparks,
    stirring: false,
    yawnIn: NEVER,
    stretching: false,
    rocking: -1,
    staticIn: -1,
    staticFrom: null,
  };
}

/** Puts what a mark of no one in the flock draws on a field. */
function putOn(field: Field, mark: Mark): void {
  const { character, column, row } = mark;
  const place = standingAt(mark);
  if (row === 0 && character === "@") {
    field.you.x = place.x;
    field.you.lastX = place.x;
  } else if (row === 0 && isKeyOf(character, LETTERS)) {
    const id = field.nextId++;
    field.rug.push({ id, kind: kindOf(character), x: place.x, pushed: 0 });
  } else if (row > 0 && character === "o") {
    field.yawns.push({ ...place, fromX: place.x, steps: 0 });
  } else if (row > 0 && character === "*") {
    field.sparks.push(place);
  } else if (row > 0 && isKeyOf(character.toLowerCase(), LETTERS)) {
    field.tumblers.push({
      ...place,
      id: field.nextId++,
      kind: kindOf(character.toLowerCase()),
      fromX: place.x,
      fromY: place.y,
      toX: place.x,
      fallSteps: NEVER,
      steps: 0,
      side: 1,
    });
  } else {
    throw new Error(
      `"${character}" draws nothing at column ${String(column)}, ${String(row)} rows up.`,
    );
  }
}

/** Returns the place of what a mark draws, which hasn't moved. */
function standingAt({ column, row }: Mark): Moving {
  const x = middleOf(column);
  const y = middleOf(row);
  return { x, y, lastX: x, lastY: y };
}

/** Returns the middle of a column or a row, in widths. */
function middleOf(index: number): number {
  return index + 0.5;
}

/** Returns the kind a letter writes. */
function kindOf(letter: string): SleeperKind {
  if (!isKeyOf(letter, LETTERS)) throw new Error(`"${letter}" is no kind.`);
  return LETTERS[letter];
}
