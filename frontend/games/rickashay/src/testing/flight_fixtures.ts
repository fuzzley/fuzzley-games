// Rounds made by hand, as playRound() plays them, so the view, the scene
// and the shell can play a round of each kind of event, and the rules'
// specs hold fly() and playRound() to each: a flight for each kind of
// event, each on a field 11 deep, its wall drawn as a picture by
// wallFrom() and worked out by `flight_flier.ts`.

import { AIMS } from "@fz/brick-wall/rules/aims";
import { COLUMNS, RADIUS } from "@fz/brick-wall/rules/field";
import type { RoundStart } from "../rules/flight/events";
import { FLIGHT_RULES, type FlightRules, STAND_OFF } from "../rules/tuning";
import {
  type Flier,
  type FlightFixture,
  flown,
  startOn,
  sure,
} from "./flight_flier";

export { FIXTURE_WALL_RULES, type FlightFixture } from "./flight_flier";

/** The ceiling's flat on a field 11 deep, a radius under it. */
const CEILING = 11 - RADIUS;

/** The side walls' flats, a radius in from each. */
const LEFT_WALL = RADIUS;
const RIGHT_WALL = COLUMNS - RADIUS;

/** The aims the fixtures are shot at: 45°, and the lowest, 8°. */
const AT_45 = 148;
const LOWEST = 0;

/**
 * Flies a shot at 45° from the floor's middle off the right wall, up under
 * the brick at column 8 of row 5, and turns it off its lower face to land
 * at x = 4, telling the flier what the brick does.
 */
function offTheCorner(
  start: RoundStart,
  met: (flier: Flier, cell: number) => Flier,
): FlightFixture {
  return flown(start, AT_45, (flier, cell) =>
    met(
      flier
        .turn({ x: RIGHT_WALL }, "wall")
        .turn({ y: 5 - RADIUS }, "brick", [cell(8, 5)]),
      cell(8, 5),
    ).land(),
  );
}

/**
 * Flies a shot at 45° from x = 4.75 off the right wall to the brick at
 * column 8 of row 5, down to the floor, where it spends a floor bounce,
 * off the left wall to the brick at column 1 of row 5, and down to land at
 * x = 5.75, telling the flier what each brick does.
 */
function bothCorners(
  start: RoundStart,
  first: (flier: Flier, cell: number) => Flier,
  second: (flier: Flier, cell: number) => Flier,
  rules: FlightRules = FLIGHT_RULES,
): FlightFixture {
  return flown(
    start,
    AT_45,
    (flier, cell) =>
      second(
        first(
          flier
            .turn({ x: RIGHT_WALL }, "wall")
            .turn({ y: 5 - RADIUS }, "brick", [cell(8, 5)]),
          cell(8, 5),
        )
          .floor()
          .turn({ x: LEFT_WALL }, "wall")
          .turn({ y: 5 - RADIUS }, "brick", [cell(1, 5)]),
        cell(1, 5),
      ).land(),
    rules,
  );
}

/** A plain shot wears a tough brick, which holds, and turns off its face. */
function plain(): FlightFixture {
  return offTheCorner(
    startOn(
      ["ooooooooo", "ooooooooo", ".........", ".........", "o.......2"],
      5,
    ),
    (flier, cell) => flier.strike(cell),
  );
}

/** The aim at 60°, steeper than 45°, so a 45° face it meets sends it off shallow. */
const AT_60 = 208;

/**
 * Flies a shot at 60° from where its start puts the fuzzball to the face
 * of the brick at column 4 of row 5 it meets first, told how it turns off
 * it and what the brick does, then off the left wall to land.
 */
function offTheLeft(
  start: RoundStart,
  met: (flier: Flier, cell: number) => Flier,
): FlightFixture {
  return flown(start, AT_60, (flier, cell) =>
    met(flier, cell(4, 5)).turn({ x: LEFT_WALL }, "wall").land(),
  );
}

/**
 * A shot meets the cut across a tough brick's floorward left corner, which
 * swaps its two speeds and sends it back down shallow, and strikes it.
 */
function corner(): FlightFixture {
  return offTheLeft(
    startOn(["ooooooooo", ".........", ".........", "....2...."], 5, {
      x: 1.3,
    }),
    (flier, cell) =>
      flier.swap({ sum: 4 + 5 - RADIUS }, "brick", [cell]).strike(cell),
  );
}

/**
 * A shot meets the long face of a ramp whose right angle sits in its
 * cell's ceilingward right corner, which sends it back down shallow; the
 * bricks the level needs wait over the jump line, so the wall jumps.
 */
function ramp(): FlightFixture {
  return offTheLeft(
    startOn(["ooooooooo", ".........", ".........", "....7...."], 5, {
      x: 1.5,
    }),
    (flier, cell) =>
      flier.swap({ sum: 4 + 5 + 1 - STAND_OFF }, "brick", [cell]),
  );
}

/** The aim at 120°, as steep as {@link AT_60} the other way. */
const AT_120 = 448;

/**
 * A shot at 120° from x = 7.7 meets a gem's floorward right face, which
 * swaps its two speeds and sends it down shallow the other way, and breaks
 * it, then turns off the right wall to land; the bricks the level needs
 * wait over the jump line, so the wall jumps.
 */
function gem(): FlightFixture {
  return flown(
    startOn(["ooooooooo", ".........", ".........", "....G...."], 5, {
      x: 7.7,
    }),
    AT_120,
    (flier, cell) =>
      flier
        .swap({ difference: 4.5 - 5.5 + 0.5 + STAND_OFF }, "brick", [
          cell(4, 5),
        ])
        .strike(cell(4, 5))
        .turn({ x: RIGHT_WALL }, "wall")
        .land(),
  );
}

/** A plain shot breaks the last brick the level needs, beside steel it doesn't: cleared. */
function cleared(): FlightFixture {
  return offTheCorner(
    startOn(["##.....##", ".........", "#.......o"], 5),
    (flier, cell) => flier.strike(cell),
  );
}

/** A plain shot wears a brick while the wall's lowest row stands a row over the floor: its step loses the level. */
function lost(): FlightFixture {
  return offTheCorner(
    startOn(
      [
        "ooooooooo",
        "........2",
        ".........",
        ".........",
        ".........",
        "ooo......",
      ],
      1,
    ),
    (flier, cell) => flier.strike(cell),
  );
}

/** A plain shot breaks the one brick the level needs under the jump line: the wall jumps, and the next shot is hot. */
function jumped(): FlightFixture {
  return offTheCorner(
    startOn(["ooooooooo", ".........", ".........", "........o"], 5),
    (flier, cell) => flier.strike(cell),
  );
}

/** A plain shot turns off a plated brick's plate, which takes nothing. */
function shielded(): FlightFixture {
  return offTheCorner(
    startOn(["ooooooooo", "ooooooooo", ".........", "........v"], 5),
    (flier, cell) => flier.shielded(cell, "plate"),
  );
}

/**
 * A shot at 45° from x = 4.75 climbs the alley by the right wall, striking
 * the column of tough bricks beside it six times, runs along the attic
 * over the top course, striking it four times and earning a floor bounce
 * at its tenth strike, comes down off the left wall to spend it on the
 * floor, and strikes the column from under it before it lands.
 */
function rally(): FlightFixture {
  const start = startOn(
    [
      "....3333.",
      ".......3.",
      ".......3.",
      ".......3.",
      ".......3.",
      ".......3.",
    ],
    4,
    { x: 4.75 },
  );
  return flown(start, AT_45, (flier, cell) => {
    flier.turn({ x: RIGHT_WALL }, "wall");
    for (const row of [4, 5, 6, 7, 8, 9]) {
      flier
        .turn({ x: 8 + RADIUS }, "brick", [cell(7, row)])
        .strike(cell(7, row))
        .turn({ x: RIGHT_WALL }, "wall");
    }
    for (const column of [7, 6, 5, 4]) {
      flier
        .turn({ y: CEILING }, "ceiling")
        .turn({ y: 10 + RADIUS }, "brick", [cell(column, 9)])
        .strike(cell(column, 9));
    }
    return flier
      .turn({ y: CEILING }, "ceiling")
      .turn({ x: LEFT_WALL }, "wall")
      .floor()
      .turn({ x: RIGHT_WALL }, "wall")
      .turn({ y: 4 - RADIUS }, "brick", [cell(7, 4)])
      .strike(cell(7, 4))
      .land();
  });
}

/** A plain shot breaks a spring brick, earning a floor bounce, which it spends on the floor before it strikes a brick and lands. */
function spring(): FlightFixture {
  return bothCorners(
    startOn(["ooooooooo", "ooooooooo", ".o......S"], 5, { x: 4.75 }),
    (flier, cell) => flier.strike(cell),
    (flier, cell) => flier.strike(cell),
  );
}

/** A hot shot breaks a tough brick of two with a strike, spends the floor bounce it left with, and breaks another. */
function hot(): FlightFixture {
  return bothCorners(
    startOn(["ooooooooo", "ooooooooo", ".2......2"], 5, { x: 4.75, hot: true }),
    (flier, cell) => flier.strike(cell),
    (flier, cell) => flier.strike(cell),
  );
}

/**
 * A hot shot turns off a lock of a bolt still shut, spends its floor
 * bounce, slides the bolt back at its fourth turn, off the left wall, and
 * breaks the other lock of a bolt, now open.
 */
function bolt(): FlightFixture {
  return bothCorners(
    startOn(["ooooooooo", "ooooooooo", ".x......x"], 5, { x: 4.75, hot: true }),
    (flier, cell) => flier.shielded(cell, "lock"),
    (flier, cell) => flier.strike(cell),
  );
}

/**
 * A hot shot, by rules that let a fuzzball hold one floor bounce, breaks a
 * spring brick while it holds its own, so the spring's is lost, though
 * announced; it spends its own on the floor and breaks a brick.
 */
function capped(): FlightFixture {
  return bothCorners(
    startOn(["ooooooooo", "ooooooooo", ".o......S"], 5, { x: 4.75, hot: true }),
    (flier, cell) => flier.strike(cell),
    (flier, cell) => flier.strike(cell),
    { ...FLIGHT_RULES, mostBounces: 1 },
  );
}

/**
 * A shot at the lowest aim turns off the right wall, the left and the
 * right, and fourth off a lock of a bolt at the foot of row 4, where the
 * left wall would be, still shut as that turn draws its bolt; then, off
 * the side walls three times more, it is bored and drops home.
 */
function lockMet(): FlightFixture {
  return flown(startOn(["x........"], 4), LOWEST, (flier, cell) =>
    sideTurns(flier, 3)
      .turn({ x: 1 + RADIUS }, "brick", [cell(0, 4)])
      .shielded(cell(0, 4), "lock")
      .turn({ x: RIGHT_WALL }, "wall")
      .turn({ x: LEFT_WALL }, "wall")
      .turn({ x: RIGHT_WALL }, "wall")
      .bored(),
  );
}

/**
 * A shot at 45° from x = 4.75 rises through a floor of hatches in row 7,
 * is held up three times between them and the ceiling, the hatches opening
 * at the third, and falls through them to land, never striking; the brick
 * the level needs waits over the ceiling, so the wall jumps.
 */
function hatch(): FlightFixture {
  const start = startOn(
    ["o........", ".........", ".........", ".........", "========="],
    7,
    { x: 4.75 },
  );
  const bar = { y: 8 + RADIUS };
  return flown(start, AT_45, (flier, cell) =>
    flier
      .turn({ x: RIGHT_WALL }, "wall")
      .turn({ y: CEILING }, "ceiling")
      .turn({ x: LEFT_WALL }, "wall")
      .turn(bar, "bar", [cell(0, 7)])
      .hold(cell(0, 7))
      .turn({ y: CEILING }, "ceiling")
      .turn(bar, "bar", [cell(5, 7)])
      .hold(cell(5, 7))
      .turn({ y: CEILING }, "ceiling")
      .turn({ x: RIGHT_WALL }, "wall")
      .turn(bar, "bar", [cell(6, 7)])
      .hold(cell(6, 7))
      .turn({ y: CEILING }, "ceiling")
      .turn({ x: LEFT_WALL }, "wall")
      .land(),
  );
}

/**
 * A shot at 45° from the floor's middle crosses into a portal's eye in
 * row 2, comes out of its twin's in row 5, flying the same way, and turns
 * off the ceiling and both walls to land, never striking; the brick the
 * level needs waits over the ceiling, so the wall jumps and the portals
 * sink.
 */
function teleport(): FlightFixture {
  const start = startOn(
    [
      "o........",
      ".........",
      ".........",
      ".........",
      ".........",
      ".........",
      "..@......",
      ".........",
      ".........",
      "......@..",
    ],
    2,
  );
  return flown(start, AT_45, (flier, cell) =>
    flier
      .teleport({ y: 2 + RADIUS }, cell(6, 2), cell(2, 5))
      .turn({ y: CEILING }, "ceiling")
      .turn({ x: RIGHT_WALL }, "wall")
      .turn({ x: LEFT_WALL }, "wall")
      .land(),
  );
}

/** The wall of the shots at the lowest aim: two rows by the ceiling, which the shot never reaches. */
const HIGH_WALL = ["ooooooooo", "ooooooooo"];

/**
 * A shot at the lowest aim rattles up between the side walls, seven turns,
 * strikes nothing, and yawns at the bored distance, then drops home.
 */
function bored(): FlightFixture {
  return flown(startOn(HIGH_WALL, 9), LOWEST, (flier) =>
    sideTurns(flier, 7).bored(),
  );
}

/**
 * The shot of {@link bored}, flown by rules that bring a flight home at 50
 * units, so its guard meets it after six turns, before it would have been
 * bored.
 */
function guard(): FlightFixture {
  return flown(
    startOn(HIGH_WALL, 9),
    LOWEST,
    (flier) => sideTurns(flier, 6).guard("length"),
    { ...FLIGHT_RULES, longest: 50 },
  );
}

/** The aim at 30°, shallower than 45°. */
const AT_30 = 88;

/**
 * A shot at 30° flies into the joint of a steel brick's floorward flat and
 * the cut across its floorward left corner, at x = 4 in row 2: the flat
 * turns it, and it still flies into the cut, which turns it again where it
 * is; by rules that bring a flight home after two turns running with no
 * flight between them, its guard drops it home from there.
 */
function turnsGuard(): FlightFixture {
  const [dx, dy] = sure(AIMS[AT_30]);
  const start = startOn(
    [
      "ooooooooo",
      "ooooooooo",
      ...Array<string>(6).fill("........."),
      "....#....",
    ],
    2,
    { x: 4 - (dx * (2 - 2 * RADIUS)) / dy },
  );
  return flown(
    start,
    AT_30,
    (flier, cell) =>
      flier
        .turn({ y: 2 - RADIUS }, "brick", [cell(4, 2)])
        .swapAgain("brick", [cell(4, 2)])
        .guard("turns"),
    { ...FLIGHT_RULES, stillTurns: 2 },
  );
}

/** Returns a flier at the lowest aim turned off the side walls a number of times, the right first. */
function sideTurns(flier: Flier, turns: number): Flier {
  for (let turn = 0; turn < turns; turn++) {
    flier.turn({ x: turn % 2 === 0 ? RIGHT_WALL : LEFT_WALL }, "wall");
  }
  return flier;
}

/**
 * Rounds made by hand, by what each shows: a plain shot; a level cleared,
 * one lost and a wall's jump; a plated face; a long rally, its floor
 * bounce earned and spent; a spring brick's; a hot shot's; a floor bounce
 * lost at the most a fuzzball holds; a lock's bolt; a lock met at the turn
 * that draws its bolt; the hatches' holds; a portal; a bored fuzzball's
 * yawn; a guard at the longest flight, and one at turns in place; a
 * brick's cut corner; a ramp's long face; and a gem's.
 */
export const FLIGHT_FIXTURES = {
  plain: plain(),
  cleared: cleared(),
  lost: lost(),
  jumped: jumped(),
  shielded: shielded(),
  rally: rally(),
  spring: spring(),
  hot: hot(),
  capped: capped(),
  bolt: bolt(),
  lockMet: lockMet(),
  hatch: hatch(),
  teleport: teleport(),
  bored: bored(),
  guard: guard(),
  turnsGuard: turnsGuard(),
  corner: corner(),
  ramp: ramp(),
  gem: gem(),
} as const satisfies Readonly<Record<string, FlightFixture>>;

/** A fixture's name, such as "rally". */
export type FixtureName = keyof typeof FLIGHT_FIXTURES;
