// What the game says of a level in play, in the words on the screen or
// fewer: each goal's name, as the bar says it beside its picture, the line
// about what a level brings in new, each square's name, as the grid over
// the board says it, and what the announcer says as a level begins and as
// it ends. Per-move announcements live in `describe_move.ts`.

import { count, listed } from "@fz/core/format";
import { itemAt } from "@fz/core/records";
import type { Wind } from "../board/board";
import type { DustLayers } from "../catalog/elements";
import type { Goal } from "../catalog/goals";
import type { Fuzzball, Piece } from "../catalog/pieces";
import type { SpecialId } from "../catalog/specials";
import type { NewThing } from "../levels/level";
import { LEVEL_BRICK_LAYERS } from "../levels/levels";

/** The most layers a brick on a level's board has. */
const MOST_BRICK_LAYERS = itemAt(
  LEVEL_BRICK_LAYERS,
  LEVEL_BRICK_LAYERS.length - 1,
);

/** The line about each thing a level can bring in new: what you do, then what it does. */
const NEW_THING_LINES: Readonly<Record<NewThing, string>> = {
  bunch: "Swap 2 fuzzballs to line up 3 of a kind.",
  dasher:
    "Line up 4 to make a dasher. It clears the row or column its fur points along.",
  wisp: "Make a square of 4 to get a wisp. It floats to where you need it.",
  puffer:
    "Line up 5 in an L or a T to make a puffer. Swap it to clear the squares around it.",
  frizzball:
    "Line up 5 to make a frizzball. Swap it with a fuzzball to gather all of that kind.",
  pair: "Swap 2 special fuzzballs with each other. They go off together.",
  dust: "Line up 3 on dusty squares to dust them off.",
  brick: "Line up 3 next to a brick to break it.",
  "thick-brick": `Thick bricks have up to ${String(MOST_BRICK_LAYERS)} layers. Line up 3 next to one to knock a layer off.`,
  cage: "Line up a caged fuzzball to free it.",
  sleepyhead:
    "Get each sleepyhead to the bottom row. Clear the fuzzballs under it.",
  burr: "You can't swap a fuzzball that has a burr. Line up 3 next to it to brush the burr off.",
  wind: "The wind is blowing. Fuzzballs fall the way it blows.",
  "turning-wind": "The wind turns every few moves. Watch the arrow.",
};

/** Describes a goal as it is said, as the bar shows it: the goal, and what it still asks for, 0 once met. */
export interface GoalSaid {
  readonly goal: Goal;
  readonly left: number;
}

/** Describes the wind as it is said, as the bar's arrow shows it: the way it blows, and the moves until it turns, or null for one that never does. */
export interface WindSaid {
  readonly blows: Wind;
  readonly turnsIn: number | null;
}

/** Describes a level as it is said begun, as the bar shows it. */
export interface LevelSaid {
  readonly level: { readonly number: number; readonly name: string };
  readonly goals: readonly GoalSaid[];
  readonly movesLeft: number;
  /** The wind, or null for a level with none. */
  readonly wind: WindSaid | null;
}

/** Describes a square as the grid over the board names it, as `RunState` shows it. */
export interface SquareSaid {
  /** What it holds, as the screen shows it, a dasher's way the screen's; or null for nothing. */
  readonly piece: Piece | null;
  readonly dust: DustLayers;
}

/** Each special, as a square's name says it after its kind: a dasher with the way it runs on the screen. */
const SPECIAL_NAMES: Readonly<Record<SpecialId, string>> = {
  "dasher-across": "dasher, across",
  "dasher-down": "dasher, down",
  puffer: "puffer",
  wisp: "wisp",
};

/** A square's dust, as its name says it, by its layers, or null for none. */
const DUST_NAMES: Readonly<Record<DustLayers, string | null>> = {
  0: null,
  1: "on dust",
  2: "on thick dust",
};

/** Returns a goal's name, as the bar says it beside its picture: its kind of fuzzball, or the element it clears. */
export function goalName(goal: Goal): string {
  switch (goal.what) {
    case "gather":
      return goal.kind;
    case "dust":
      return "dust";
    case "brick":
      return "bricks";
    case "cage":
      return "cages";
    case "sleepyhead":
      return "sleepyheads";
  }
}

/** Returns a goal's count, as said: "20 blue", "16 dust", "1 cage". */
export function goalCount(goal: Goal, asked: number): string {
  switch (goal.what) {
    case "gather":
      return `${String(asked)} ${goal.kind}`;
    case "dust":
      return `${String(asked)} dust`;
    case "brick":
      return count(asked, "brick", "bricks");
    case "cage":
      return count(asked, "cage", "cages");
    case "sleepyhead":
      return count(asked, "sleepyhead", "sleepyheads");
  }
}

/** Returns the line about something a level brings in new. */
export function newThingLine(thing: NewThing): string {
  return NEW_THING_LINES[thing];
}

/**
 * Returns what is said as a level begins, as a list of what the bar shows:
 * its number and name, its goals, its moves and the wind: "Level 28, Gale.
 * 16 dust. 18 moves. Wind right, turns in 2."
 */
export function describeLevelBegun({
  level,
  goals,
  movesLeft,
  wind,
}: LevelSaid): string {
  const parts = [
    `Level ${String(level.number)}, ${level.name}`,
    goalsAsked(goals),
    count(movesLeft, "move", "moves"),
  ];
  if (wind !== null) {
    const { blows, turnsIn } = wind;
    const turning = turnsIn === null ? "" : `, turns in ${String(turnsIn)}`;
    parts.push(`Wind ${blows}${turning}`);
  }
  return sentences(parts);
}

/** Returns what is said as a level is cleared, as its card shows it: "Level 12 cleared. 3 stars. 4 moves to spare." */
export function describeCleared(
  level: number,
  stars: number,
  spare: number,
): string {
  const parts = [
    `Level ${String(level)} cleared`,
    count(stars, "star", "stars"),
  ];
  if (spare > 0) parts.push(`${count(spare, "move", "moves")} to spare`);
  return sentences(parts);
}

/** Returns what is said as a level runs out of moves, as its card shows it: "Out of moves. 6 blue and 2 cages left." */
export function describeOver(goals: readonly GoalSaid[]): string {
  return sentences(["Out of moves", `${goalsAsked(goals)} left`]);
}

/**
 * Returns a square's name, as the grid over the board says it: what it
 * holds, then the dust under it, "Red, caged", "Blue dasher, across" or
 * "Brick, 2 layers, on thick dust".
 */
export function describeSquare({ piece, dust }: SquareSaid): string {
  const dustName = DUST_NAMES[dust];
  const names = [pieceName(piece), ...(dustName === null ? [] : [dustName])];
  return capitalized(names.join(", "));
}

/** Returns parts said as sentences, each begun with a capital and ended with a full stop. */
export function sentences(parts: readonly string[]): string {
  return parts.map((part) => `${capitalized(part)}.`).join(" ");
}

/** Returns words begun with a capital. */
export function capitalized(words: string): string {
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

/** Returns what is said of goals still asking for something, as a level begins or ends: "20 blue and 1 cage". */
function goalsAsked(goals: readonly GoalSaid[]): string {
  return listed(
    goals.flatMap(({ goal, left }) =>
      left > 0 ? [goalCount(goal, left)] : [],
    ),
  );
}

/** Returns what a square holds, as its name says it, "empty" for nothing. */
function pieceName(piece: Piece | null): string {
  if (piece === null) return "empty";
  switch (piece.what) {
    case "fuzzball":
      return fuzzballName(piece);
    case "brick":
      return `brick, ${count(piece.layers, "layer", "layers")}`;
    case "frizzball":
    case "sleepyhead":
      return piece.what;
  }
}

/** Returns a fuzzball's name: its kind, then the special it is, or the cage and the burr it wears, "red, caged". */
function fuzzballName({ kind, special, caged, burred }: Fuzzball): string {
  if (special !== null) return `${kind} ${SPECIAL_NAMES[special]}`;
  const wears = [
    ...(caged ? ["caged"] : []),
    ...(burred ? ["with a burr"] : []),
  ];
  return [kind, ...wears].join(", ");
}
