// Rounds made by hand, as playRound() will play them, for the view, the
// scene, the shell and the run to build against before the flight is
// written; flight_invariants.ts holds the checks on their event order and
// tracks. Each round is played on a field 11 deep but the bored one, its wall
// drawn as a picture by wallFrom(), its places worked out by hand and its
// moments from them.

import { AIMS_PER_DEGREE, FIRST_AIM_DEGREES } from "@fz/brick-wall/rules/aims";
import { COLUMNS, RADIUS, SIDE_MARGIN } from "@fz/brick-wall/rules/field";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import type { Waypoint } from "@fz/brick-wall/rules/track";
import { clamp, multiplierAt } from "@fz/core/math";
import { type BrickKindId, brickKind } from "../rules/catalog/bricks";
import type {
  BallRole,
  BallTrack,
  BreakCause,
  Flight,
  FlightEvent,
  TurnOff,
  ZapPattern,
} from "../rules/flight/events";
import { WALL_LEGEND } from "../rules/levels/legend";
import type {
  Round,
  RoundOutcome,
  RoundResult,
  RoundStart,
} from "../rules/round/round";
import type { Boon, Charge, Shot } from "../rules/shot";
import {
  BORED,
  JUMP_POINTS,
  LAUNCH_GAP,
  STREAK,
  ZAP_DELAY,
  ZAP_HITS,
} from "../rules/tuning";
import type { Wall } from "../rules/wall/wall";

/** Describes a round made by hand: where it starts, its shot, the level's boon, and the round it plays. */
export interface FlightFixture {
  readonly start: RoundStart;
  readonly shot: Shot;
  readonly levelBoon: Boon;
  readonly round: Round;
}

/** A place in the field, x across from the left wall and y up from the floor. */
type Place = readonly [x: number, y: number];

/** Describes a fuzzball's heading: how far across and up it flies in a unit. */
interface Heading {
  readonly dx: number;
  readonly dy: number;
}

/** Returns a value a fixture's drawing promises, throwing if the fixture is drawn wrong. */
function sure<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new RangeError("A flight fixture is drawn wrong.");
  }
  return value;
}

/** Returns a shot at an angle, in degrees counter-clockwise from the floor on the right, with a charge. */
function shotAt(degrees: number, charge: Charge): Shot {
  return { aim: (degrees - FIRST_AIM_DEGREES) * AIMS_PER_DEGREE, charge };
}

/** Returns a fuzzball's waypoints through places, leaving at a moment and flying a unit a unit. */
function pathOf(at: number, places: readonly Place[]): Waypoint[] {
  let flown = at;
  return places.map(([x, y], index) => {
    const [fromX, fromY] = places[index - 1] ?? [x, y];
    flown += Math.hypot(x - fromX, y - fromY);
    return { at: flown, x, y };
  });
}

/** Returns the moment a fuzzball passes a place on the leg of its path from its waypoint `index`. */
function atOn(path: readonly Waypoint[], index: number, [x, y]: Place): number {
  const from = sure(path[index]);
  return from.at + Math.hypot(x - from.x, y - from.y);
}

/** Returns a fuzzball's heading on the leg of its path from its waypoint `index`. */
function headingOn(path: readonly Waypoint[], index: number): Heading {
  const from = sure(path[index]);
  const to = sure(path[index + 1]);
  const span = to.at - from.at;
  return { dx: (to.x - from.x) / span, dy: (to.y - from.y) / span };
}

/** Returns a fuzzball's launch from the start of its path. */
function launchOf(
  ball: number,
  role: BallRole,
  path: readonly Waypoint[],
  charge: number,
  hot = false,
): FlightEvent {
  const { at, x, y } = sure(path[0]);
  const { dx, dy } = headingOn(path, 0);
  return { at, kind: "launch", ball, role, x, y, dx, dy, charge, hot };
}

/** Returns a fuzzball's turn at its waypoint `index`, off what it met. */
function turnOf(
  ball: number,
  path: readonly Waypoint[],
  index: number,
  off: TurnOff,
): FlightEvent {
  const { at, x, y } = sure(path[index]);
  const { dx, dy } = headingOn(path, index);
  return { at, kind: "turn", ball, x, y, dx, dy, off };
}

/** Returns a fuzzball's landing at the end of its path. */
function landOf(ball: number, path: readonly Waypoint[]): FlightEvent {
  const { at, x } = sure(path.at(-1));
  return { at, kind: "land", ball, x };
}

/** Returns a strike, which takes hits off a brick, leaves it some, and leaves the fuzzball a charge. */
function strikeOf(
  at: number,
  ball: number,
  cell: number,
  [took, left]: readonly [took: number, left: number],
  charge: number,
): FlightEvent {
  return { at, kind: "strike", ball, cell, took, left, charge, earthed: false };
}

/**
 * Returns a break, scored as plan.md's "The feel, in numbers" scores one:
 * its kind's points for each hit it had whole, times the streak's
 * multiplier.
 */
function breakOf(
  at: number,
  cell: number,
  [brick, full]: readonly [brick: BrickKindId, full: number],
  by: BreakCause,
  streak: number,
): FlightEvent {
  const points = brickKind(brick).points * full * multiplierAt(streak, STREAK);
  return { at, kind: "break", cell, brick, by, streak, points };
}

/** Returns a zap, which lands half a unit after the break that set it off. */
function zapOf(
  brokeAt: number,
  cell: number,
  pattern: ZapPattern,
  reaches: readonly number[],
): FlightEvent {
  return { at: brokeAt + ZAP_DELAY, kind: "zap", cell, pattern, reaches };
}

/**
 * Returns the wall a round leaves: each brick struck with the hits its last
 * strike left, each brick a zap reached with the zap's hits taken off, each
 * broken or sunk brick gone, and the wall come down.
 */
function wallAfter(
  wall: Wall,
  events: readonly FlightEvent[],
  rowsDown: number,
  sunk: readonly number[],
): Wall {
  const hits = wall.bricks.map((brick) => brick?.hits ?? 0);
  const gone = new Set(sunk);
  for (const event of events) {
    if (event.kind === "strike") {
      hits[event.cell] = event.left;
    } else if (event.kind === "zap") {
      for (const cell of event.reaches) {
        hits[cell] = Math.max(0, sure(hits[cell]) - ZAP_HITS);
      }
    } else if (event.kind === "break") {
      gone.add(event.cell);
    }
  }
  return {
    bricks: wall.bricks.map((brick, cell) =>
      brick === null || gone.has(cell)
        ? null
        : { ...brick, hits: sure(hits[cell]) },
    ),
    rows: wall.rows,
    lowestRow: wall.lowestRow - rowsDown,
  };
}

/** Describes a round made by hand, which {@link played} makes a fixture of. */
interface Played {
  readonly start: RoundStart;
  readonly shot: Shot;
  readonly levelBoon: Boon;
  /** Each fuzzball's events, and each zap after the break that set it off, in order at each moment. */
  readonly events: readonly FlightEvent[];
  readonly tracks: readonly BallTrack[];
  readonly rowsDown: number;
  readonly jumped: boolean;
  readonly result: RoundResult;
  /** The cells of the bricks the wall's step sank into the floor. */
  readonly sunk?: readonly number[];
}

/**
 * Returns the fixture of a round made by hand: its events by moment, what
 * it came to, counted from them, and the next round's start, where the
 * player's fuzzball landed, held off the side walls, with the wall the
 * round leaves and the level's boon if the wall jumped.
 */
function played({
  start,
  shot,
  levelBoon,
  events,
  tracks,
  rowsDown,
  jumped,
  result,
  sunk = [],
}: Played): FlightFixture {
  // A stable sort, which keeps the order each moment's events are written in.
  const ordered = [...events].sort((a, b) => a.at - b.at);
  const breaks = ordered.flatMap((event) =>
    event.kind === "break" ? [event] : [],
  );
  const landings = ordered.flatMap((event) =>
    event.kind === "land" ? [event] : [],
  );
  const outcome: RoundOutcome = {
    broken: breaks.length,
    points: breaks.reduce(
      (sum, { points }) => sum + points,
      jumped ? JUMP_POINTS : 0,
    ),
    rowsDown,
    jumped,
    freed: ordered.filter(({ kind }) => kind === "free").length,
    result,
  };
  const flight: Flight = {
    events: ordered,
    tracks,
    length: Math.max(...ordered.map(({ at }) => at)),
    capped: 0,
  };
  const waits = sure(landings.find(({ ball }) => ball === 0)).x;
  const next: RoundStart = {
    wall: wallAfter(start.wall, ordered, rowsDown, sunk),
    depth: start.depth,
    x: clamp(waits, SIDE_MARGIN, COLUMNS - SIDE_MARGIN),
    crew: start.crew,
    boon: jumped ? levelBoon : null,
  };
  return { start, shot, levelBoon, round: { flight, outcome, next } };
}

/** Returns where a level's round starts on a field 11 deep, its fuzzball waiting at the floor's middle. */
function startOn(
  wall: Wall,
  {
    friends = [],
    boon = null,
  }: { friends?: number[]; boon?: Boon | null } = {},
): RoundStart {
  return { wall, depth: 11, x: 4.5, crew: { friends }, boon };
}

// The places most of the rounds pass: where the fuzzball waits, the right
// wall it meets at 45°, and the places under the bricks of the diagonal it
// then climbs, at column 8 of row 5, column 7 of row 6 and column 6 of
// row 7.
const WAITS: Place = [4.5, RADIUS];
const RIGHT_WALL: Place = [8.75, 4.5];
const UNDER_8_5: Place = [8.5, 4.75];
const UNDER_7_6: Place = [7.5, 5.75];
const UNDER_6_7: Place = [6.5, 6.75];

/** The path of a plain shot at 45° that turns off the brick at column 8 of row 5 and lands at x = 4. */
const OFF_8_5: readonly Place[] = [WAITS, RIGHT_WALL, UNDER_8_5, [4, RADIUS]];

/** The moment a shot along {@link OFF_8_5} strikes the brick at column 8 of row 5. */
const STRUCK_8_5 = sure(pathOf(0, OFF_8_5)[2]).at;

/**
 * Returns a plain shot at 45° that strikes the brick at column 8 of row 5,
 * wall cell 8 of a wall whose lowest row is row 5, takes hits off it and
 * leaves it some, followed by what breaking it set off, and turns.
 */
function offTheCorner(
  wall: Wall,
  hits: readonly [took: number, left: number],
  broke: readonly FlightEvent[],
): Pick<Played, "start" | "shot" | "levelBoon" | "events" | "tracks"> {
  const path = pathOf(0, OFF_8_5);
  return {
    start: startOn(wall),
    shot: shotAt(45, 0),
    levelBoon: "hot",
    events: [
      launchOf(0, "player", path, 0),
      turnOf(0, path, 1, "side"),
      turnOf(0, path, 2, "face"),
      strikeOf(STRUCK_8_5, 0, 8, hits, 0),
      ...broke,
      landOf(0, path),
    ],
    tracks: [{ ball: 0, role: "player", waypoints: path }],
  };
}

/** A plain shot wears a tough brick, which holds, and turns off its face. */
function plain(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "ooooooooo",
      "222222222",
      "ooooooooo",
      ".........",
      ".........",
      ".........",
      "o.......2",
    ],
    WALL_LEGEND,
    { lowestRow: 5 },
  );
  return played({
    ...offTheCorner(wall, [1, 1], []),
    rowsDown: 1,
    jumped: false,
    result: "on",
  });
}

/** A shot of charge 2 punches through a brick, unturned, and spends the rest on a tough one, which turns it. */
function punch(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "ooooooooo",
      "2o2o2o2o2",
      "ooooooooo",
      ".........",
      ".......3.",
      "........o",
    ],
    WALL_LEGEND,
    { lowestRow: 5 },
  );
  const path = pathOf(0, [WAITS, RIGHT_WALL, UNDER_7_6, [2, RADIUS]]);
  const punched = atOn(path, 1, UNDER_8_5);
  const struck = sure(path[2]).at;
  return played({
    start: startOn(wall),
    shot: shotAt(45, 2),
    levelBoon: "hot",
    events: [
      launchOf(0, "player", path, 2),
      turnOf(0, path, 1, "side"),
      strikeOf(punched, 0, 8, [1, 0], 1),
      breakOf(punched, 8, ["brick", 1], "fuzzball", 1),
      turnOf(0, path, 2, "face"),
      strikeOf(struck, 0, 16, [1, 2], 0),
      landOf(0, path),
    ],
    tracks: [{ ball: 0, role: "player", waypoints: path }],
    rowsDown: 1,
    jumped: false,
    result: "on",
  });
}

/** A shot of charge 5 punches through three bricks to the space behind the wall, and turns off the ceiling and a side wall. */
function punchThrough(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "222222222",
      "o...ooooo",
      ".....oooo",
      "..o...ooo",
      "...o..ooo",
      ".......oo",
      ".....o..o",
    ],
    WALL_LEGEND,
    { lowestRow: 5 },
  );
  const path = pathOf(0, [
    WAITS,
    RIGHT_WALL,
    [2.5, 10.75],
    [0.25, 8.5],
    [8.5, RADIUS],
  ]);
  const first = atOn(path, 1, UNDER_8_5);
  const second = atOn(path, 1, UNDER_7_6);
  const third = atOn(path, 1, UNDER_6_7);
  return played({
    start: startOn(wall),
    shot: shotAt(45, 5),
    levelBoon: "hot",
    events: [
      launchOf(0, "player", path, 5),
      turnOf(0, path, 1, "side"),
      strikeOf(first, 0, 8, [1, 0], 4),
      breakOf(first, 8, ["brick", 1], "fuzzball", 1),
      strikeOf(second, 0, 16, [1, 0], 3),
      breakOf(second, 16, ["brick", 1], "fuzzball", 2),
      strikeOf(third, 0, 24, [1, 0], 2),
      breakOf(third, 24, ["brick", 1], "fuzzball", 3),
      turnOf(0, path, 2, "ceiling"),
      turnOf(0, path, 3, "side"),
      landOf(0, path),
    ],
    tracks: [{ ball: 0, role: "player", waypoints: path }],
    rowsDown: 1,
    jumped: false,
    result: "on",
  });
}

/**
 * A plain shot breaks a row zapper, whose zap passes the steel and breaks
 * the rest of its row half a unit later, which leaves nothing the level
 * needs under the jump line: the wall jumps.
 */
function zap(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "ooooooooo",
      "2o2o2o2o2",
      "ooooooooo",
      ".........",
      ".........",
      "o2#o....-",
    ],
    WALL_LEGEND,
    { lowestRow: 5 },
  );
  const zapped = STRUCK_8_5 + ZAP_DELAY;
  return played({
    ...offTheCorner(
      wall,
      [1, 0],
      [
        breakOf(STRUCK_8_5, 8, ["rowZapper", 1], "fuzzball", 1),
        zapOf(STRUCK_8_5, 8, "row", [0, 1, 3]),
        breakOf(zapped, 0, ["brick", 1], "zap", 2),
        breakOf(zapped, 1, ["tough", 2], "zap", 3),
        breakOf(zapped, 3, ["brick", 1], "zap", 4),
      ],
    ),
    rowsDown: 3,
    jumped: true,
    result: "on",
  });
}

/**
 * A plain shot breaks a column zapper, whose zap passes the steel over it,
 * breaks three bricks and wears a fourth, as far as the ceiling, and leaves
 * the brick waiting over the ceiling whole.
 */
function columnZap(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "oooooooo3",
      "2o2o2o2oo",
      "oooooooo2",
      "........#",
      "........o",
      "oo......|",
    ],
    WALL_LEGEND,
    { lowestRow: 5 },
  );
  const zapped = STRUCK_8_5 + ZAP_DELAY;
  return played({
    ...offTheCorner(
      wall,
      [1, 0],
      [
        breakOf(STRUCK_8_5, 8, ["columnZapper", 1], "fuzzball", 1),
        zapOf(STRUCK_8_5, 8, "column", [17, 35, 44, 53]),
        breakOf(zapped, 17, ["brick", 1], "zap", 2),
        breakOf(zapped, 35, ["tough", 2], "zap", 3),
        breakOf(zapped, 44, ["brick", 1], "zap", 4),
      ],
    ),
    rowsDown: 1,
    jumped: false,
    result: "on",
  });
}

/**
 * A hot shot punches through a brick, turns off steel without losing its
 * charge, and lands at its first touch of the floor, as any fuzzball does;
 * the wall's step sinks the low steel into the floor.
 */
function hotShot(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "ooooooooo",
      "ooooooooo",
      "2o2o2o2o2",
      "ooooooooo",
      ".......#.",
      "........o",
      ".........",
      ".........",
      ".........",
      ".#.......",
    ],
    WALL_LEGEND,
    { lowestRow: 1 },
  );
  const path = pathOf(0, [WAITS, RIGHT_WALL, UNDER_7_6, [2, RADIUS]]);
  const punched = atOn(path, 1, UNDER_8_5);
  return played({
    start: startOn(wall, { boon: "hot" }),
    shot: shotAt(45, 2),
    levelBoon: "hot",
    events: [
      launchOf(0, "player", path, 5, true),
      turnOf(0, path, 1, "side"),
      strikeOf(punched, 0, 44, [1, 0], 5),
      breakOf(punched, 44, ["brick", 1], "fuzzball", 1),
      turnOf(0, path, 2, "face"),
      strikeOf(sure(path[2]).at, 0, 52, [0, 0], 5),
      landOf(0, path),
    ],
    tracks: [{ ball: 0, role: "player", waypoints: path }],
    rowsDown: 1,
    jumped: false,
    result: "on",
    sunk: [1],
  });
}

/**
 * A triple shot: the player's fuzzball breaks a brick, and its two mates,
 * leaving behind it, fly on through its place to a tough brick, which the
 * first wears and the second breaks.
 */
function triple(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "ooooooooo",
      "2o2o2o2o2",
      ".........",
      ".......2.",
      "o.......o",
    ],
    WALL_LEGEND,
    { lowestRow: 5 },
  );
  const player = pathOf(0, OFF_8_5);
  const mates = [1, 2].map((ball) => ({
    ball,
    path: pathOf(ball * LAUNCH_GAP, [
      WAITS,
      RIGHT_WALL,
      UNDER_7_6,
      [2, RADIUS],
    ]),
  }));
  return played({
    start: startOn(wall, { boon: "triple" }),
    shot: shotAt(45, 0),
    levelBoon: "triple",
    events: [
      launchOf(0, "player", player, 0),
      turnOf(0, player, 1, "side"),
      turnOf(0, player, 2, "face"),
      strikeOf(STRUCK_8_5, 0, 8, [1, 0], 0),
      breakOf(STRUCK_8_5, 8, ["brick", 1], "fuzzball", 1),
      landOf(0, player),
      ...mates.flatMap(({ ball, path }) => {
        const struck = sure(path[2]).at;
        const breaks = ball === 2;
        return [
          launchOf(ball, "mate", path, 0),
          turnOf(ball, path, 1, "side"),
          turnOf(ball, path, 2, "face"),
          strikeOf(struck, ball, 16, breaks ? [1, 0] : [1, 1], 0),
          ...(breaks ? [breakOf(struck, 16, ["tough", 2], "fuzzball", 2)] : []),
          landOf(ball, path),
        ];
      }),
    ],
    tracks: [
      { ball: 0, role: "player", waypoints: player },
      ...mates.map(({ ball, path }) => ({
        ball,
        role: "mate" as const,
        waypoints: path,
      })),
    ],
    rowsDown: 1,
    jumped: false,
    result: "on",
  });
}

/** A friend in the third ink flies behind a shot of charge 1, and breaks the tough brick the shot wore. */
function friend(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "ooooooooo",
      "2o2o2o2o2",
      ".........",
      ".........",
      "o.......2",
    ],
    WALL_LEGEND,
    { lowestRow: 5 },
  );
  const player = pathOf(0, OFF_8_5);
  const behind = pathOf(LAUNCH_GAP, OFF_8_5);
  const broke = sure(behind[2]).at;
  return played({
    start: startOn(wall, { friends: [2] }),
    shot: shotAt(45, 1),
    levelBoon: "hot",
    events: [
      launchOf(0, "player", player, 1),
      turnOf(0, player, 1, "side"),
      turnOf(0, player, 2, "face"),
      strikeOf(STRUCK_8_5, 0, 8, [1, 1], 0),
      landOf(0, player),
      launchOf(1, "friend", behind, 0),
      turnOf(1, behind, 1, "side"),
      turnOf(1, behind, 2, "face"),
      strikeOf(broke, 1, 8, [1, 0], 0),
      breakOf(broke, 8, ["tough", 2], "fuzzball", 1),
      landOf(1, behind),
    ],
    tracks: [
      { ball: 0, role: "player", waypoints: player },
      { ball: 1, role: "friend", waypoints: behind },
    ],
    rowsDown: 1,
    jumped: false,
    result: "on",
  });
}

/**
 * Returns the places a fuzzball turns at off the side walls as it flies a
 * distance from a place on a heading, the place it gets to, and the way
 * across it heads there.
 */
function sideTurns(
  [x, y]: Place,
  { dx, dy }: Heading,
  distance: number,
): { readonly turns: Place[]; readonly end: Place; readonly dx: number } {
  const turns: Place[] = [];
  let [across, up, heading, left] = [x, y, dx, distance];
  for (;;) {
    const wall = heading > 0 ? COLUMNS - RADIUS : RADIUS;
    const toWall = (wall - across) / heading;
    if (toWall >= left) {
      const end: Place = [across + heading * left, up + dy * left];
      return { turns, end, dx: heading };
    }
    across = wall;
    up += dy * toWall;
    left -= toWall;
    heading = -heading;
    turns.push([across, up]);
  }
}

/**
 * A plain shot at the lowest aim, on a field 22 deep, rattles up between
 * the side walls to a row of steel, turns off it without taking a hit or
 * touching a brick that can break, and yawns at the bored distance on its
 * way back down, then drops to the floor. The steel stands in row 14, the
 * lowest a shot this flat can fly to and still be in the air at the bored
 * distance, and the brick beside it, out of the shot's way, keeps the wall
 * from jumping.
 */
function bored(): FlightFixture {
  const wall = wallFrom(
    ["ooooooooo", "2o2o2o2o2", "ooooooooo", "ooooooooo", "######o##"],
    WALL_LEGEND,
    { lowestRow: 14 },
  );
  const radians = (FIRST_AIM_DEGREES * Math.PI) / 180;
  const dy = Math.sin(radians);
  const toSteel = (14 - RADIUS - RADIUS) / dy;
  const up = sideTurns(WAITS, { dx: Math.cos(radians), dy }, toSteel);
  const down = sideTurns(up.end, { dx: up.dx, dy: -dy }, BORED - toSteel);
  const [yawnX, yawnY] = down.end;
  const path = pathOf(0, [
    WAITS,
    ...up.turns,
    up.end,
    ...down.turns,
    down.end,
    [yawnX, RADIUS],
  ]);
  const face = up.turns.length + 1;
  const turns = path.slice(1, -2).map((_, index) => index + 1);
  const yawned = sure(path.at(-2)).at;
  return played({
    start: { ...startOn(wall), depth: 22 },
    shot: shotAt(FIRST_AIM_DEGREES, 0),
    levelBoon: "hot",
    events: [
      launchOf(0, "player", path, 0),
      ...turns.flatMap((index) => {
        if (index !== face) {
          return [turnOf(0, path, index, "side")];
        }
        const turn = turnOf(0, path, index, "face");
        const cell = Math.floor(up.end[0]);
        return [turn, strikeOf(turn.at, 0, cell, [0, 0], 0)];
      }),
      { at: yawned, kind: "yawn", ball: 0, x: yawnX, y: yawnY },
      landOf(0, path),
    ],
    tracks: [{ ball: 0, role: "player", waypoints: path }],
    rowsDown: 1,
    jumped: false,
    result: "on",
  });
}

/** A plain shot breaks the last brick the level needs, beside steel it doesn't: cleared. */
function cleared(): FlightFixture {
  const wall = wallFrom(["##.....##", ".........", "#.......o"], WALL_LEGEND, {
    lowestRow: 5,
  });
  return played({
    ...offTheCorner(
      wall,
      [1, 0],
      [breakOf(STRUCK_8_5, 8, ["brick", 1], "fuzzball", 1)],
    ),
    rowsDown: 0,
    jumped: false,
    result: "cleared",
  });
}

/** A plain shot wears a brick while the wall's lowest row stands a row over the floor: its step loses the level. */
function lost(): FlightFixture {
  const wall = wallFrom(
    [
      "ooooooooo",
      "........2",
      ".........",
      ".........",
      ".........",
      "ooo......",
    ],
    WALL_LEGEND,
    { lowestRow: 1 },
  );
  const path = pathOf(0, OFF_8_5);
  return played({
    start: startOn(wall),
    shot: shotAt(45, 0),
    levelBoon: "hot",
    events: [
      launchOf(0, "player", path, 0),
      turnOf(0, path, 1, "side"),
      turnOf(0, path, 2, "face"),
      strikeOf(STRUCK_8_5, 0, 44, [1, 1], 0),
      landOf(0, path),
    ],
    tracks: [{ ball: 0, role: "player", waypoints: path }],
    rowsDown: 1,
    jumped: false,
    result: "lost",
  });
}

/**
 * Rounds made by hand, by what each shows: a plain shot; a punch; a punch
 * through the wall to the ceiling; a row zapper's zap and the jump it
 * earns; a column zapper's zap; a hot shot that keeps its charge; a triple
 * shot; a friend; a bored fuzzball's yawn; a level cleared; and one lost.
 */
export const FLIGHT_FIXTURES = {
  plain: plain(),
  punch: punch(),
  punchThrough: punchThrough(),
  zap: zap(),
  columnZap: columnZap(),
  hotShot: hotShot(),
  triple: triple(),
  friend: friend(),
  bored: bored(),
  cleared: cleared(),
  lost: lost(),
} as const satisfies Readonly<Record<string, FlightFixture>>;
