// Hand-worked flier machinery for the rounds in `flight_fixtures.ts`:
// works out each path, told which face it meets next — a flat changes the
// sign of one speed with the aim's own speeds, and a 45° face swaps the
// fuzzball's two speeds with the signs that send it away — and counts the
// rally, the turns, the floor bounces, the holds and the bolts by the
// rules it is handed.

import { AIMS, type Aim } from "@fz/brick-wall/rules/aims";
import { COLUMNS, RADIUS, SIDE_MARGIN } from "@fz/brick-wall/rules/field";
import {
  cellAt,
  columnOf,
  fieldRowOf,
  wallRowOf,
} from "@fz/brick-wall/rules/grid";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import type { Waypoint } from "@fz/brick-wall/rules/track";
import {
  type WallRules,
  isCleared,
  lowerWall,
} from "@fz/brick-wall/rules/wall";
import { clamp, multiplierAt } from "@fz/core/math";
import { strike } from "../rules/bricks/strike";
import { type KindId, type Wall, kindOf } from "../rules/catalog/kinds";
import type {
  EarnedBy,
  Flight,
  FlightEvent,
  Guard,
  Round,
  RoundStart,
  Shield,
  TurnOff,
} from "../rules/flight/events";
import { WALL_LEGEND } from "../rules/levels/legend";
import type { Shot } from "../rules/shot";
import {
  BOUNCE_POINTS,
  FLIGHT_RULES,
  type FlightRules,
  JUMP_POINTS,
  RALLY_MARKS,
  RALLY_STEPS,
  STRIKE_POINTS,
  bounceRally,
} from "../rules/tuning";

/** Describes a round made by hand: where it starts, its shot, the rules it is flown by, and the round it plays. */
export interface FlightFixture {
  readonly start: RoundStart;
  readonly shot: Shot;
  /** The rules it is flown by: `FLIGHT_RULES`, but where a short flight is to meet a guard, or a fuzzball is to hold fewer floor bounces. */
  readonly rules: FlightRules;
  readonly round: Round;
}

/** A line the fuzzball's middle flies to: a flat's up the field, at an x, or across it, at a y. */
type Line = { readonly x: number } | { readonly y: number };

/** A 45° face's line the fuzzball's middle flies to: x + y = `sum`, or x − y = `difference`. */
type Slant = { readonly sum: number } | { readonly difference: number };

/**
 * How the fixtures' walls come down: by the catalog's needed kinds, as
 * they stand, since none holds moss, the one kind that changes between
 * rounds.
 */
export const FIXTURE_WALL_RULES: WallRules<KindId> = {
  needed: (kind) => kindOf(kind).needed,
  betweenRounds: (wall) => wall,
};

/** The events that close a moment, after its bricks, in the order `Flight.events` gives them. */
const CLOSING_ORDER = {
  "bounce-spent": 0,
  "hatches-open": 1,
  bolt: 2,
} as const;

/** An event that closes a moment. */
type Closing = Extract<
  FlightEvent,
  { readonly kind: keyof typeof CLOSING_ORDER }
>;

/** Returns a value a fixture's drawing promises, throwing if the fixture is drawn wrong. */
export function sure<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new RangeError("A flight fixture is drawn wrong.");
  }
  return value;
}

/**
 * Flies a fixture's fuzzball from where its round starts along its aim,
 * to each face it is told it meets next, writing the flight's events and
 * its track, and counting what the rules count.
 */
export class Flier {
  private x: number;
  private y: number;
  private dx: number;
  private dy: number;
  private at = 0;
  private readonly waypoints: Waypoint[];
  private readonly events: FlightEvent[] = [];
  /** The events that close the moment flown to, written once the flier flies on. */
  private closing: Closing[] = [];
  /** Each wall cell's hits left. */
  private readonly hits: number[];
  private readonly broken = new Set<number>();
  private rally = 0;
  private turns = 0;
  /** The floor bounces it held at its release. */
  private readonly released: number;
  private held: number;
  private holdsLeft: number;
  /** The rungs of the floor bounces' ladder the rally has reached. */
  private rungs = 0;
  /** The floor bounces earned and kept. */
  private kept = 0;
  private strikePoints = 0;
  private readonly marks: number[] = [];
  private lastStrike: number | null = null;

  constructor(
    private readonly start: RoundStart,
    aim: Aim,
    private readonly rules: FlightRules,
  ) {
    const [dx, dy] = sure(AIMS[aim]);
    this.x = start.x;
    this.y = RADIUS;
    this.dx = dx;
    this.dy = dy;
    this.waypoints = [{ at: 0, x: this.x, y: this.y }];
    this.hits = start.wall.bricks.map((brick) => brick?.hits ?? 0);
    this.released = start.hot ? rules.hotBounces : 0;
    this.held = this.released;
    this.holdsLeft = rules.hatchHolds;
  }

  /** Flies on to a line and turns off what met it there, which changes the sign of its speed across the line. */
  turn(line: Line, off: TurnOff, cells: readonly number[] = []): this {
    this.flyTo(line);
    if ("x" in line) {
      this.dx = -this.dx;
    } else {
      this.dy = -this.dy;
    }
    return this.turned(off, cells);
  }

  /**
   * Flies on to a 45° face's line and turns off what met it there, which
   * swaps its two speeds, with the signs that send it away.
   */
  swap(slant: Slant, off: TurnOff, cells: readonly number[]): this {
    const { x, y, dx, dy } = this;
    this.flyFor(
      "sum" in slant
        ? (slant.sum - (x + y)) / (dx + dy)
        : (slant.difference - (x - y)) / (dx - dy),
    );
    return this.swapped("sum" in slant, off, cells);
  }

  /**
   * Turns again where it turned, off a 45° face of a line x + y = c it
   * still flies into, as at the joint of a brick's flat and the cut across
   * its corner: its track gains the place again, at the moment.
   */
  swapAgain(off: TurnOff, cells: readonly number[]): this {
    this.waypoints.push({ at: this.at, x: this.x, y: this.y });
    return this.swapped(true, off, cells);
  }

  /** Flies on to the floor and turns off it, spending a floor bounce it holds. */
  floor(): this {
    if (this.held === 0) {
      throw new RangeError("A flight fixture spends a floor bounce it lacks.");
    }
    this.turn({ y: RADIUS }, "floor");
    this.held--;
    this.closing.push({ at: this.at, kind: "bounce-spent", held: this.held });
    return this;
  }

  /** Strikes a brick it turned off at this moment, and earns the floor bounce its rally or its break gives. */
  strike(cell: number): this {
    const brick = sure(this.start.wall.bricks[cell] ?? undefined);
    const { took, left } = strike(
      sure(this.hits[cell]),
      this.start.hot,
      this.rules,
    );
    this.hits[cell] = left;
    const broke = left === 0;
    if (broke) {
      this.broken.add(cell);
    }
    this.rally++;
    this.strikePoints += STRIKE_POINTS * multiplierAt(this.rally, RALLY_STEPS);
    this.lastStrike = this.at;
    if ((RALLY_MARKS as readonly number[]).includes(this.rally)) {
      this.marks.push(this.at);
    }
    const { at, rally } = this;
    this.events.push({ at, kind: "strike", cell, took, broke, rally });
    if (rally === bounceRally(this.rungs + 1, this.rules)) {
      this.rungs++;
      this.earn("rally");
    }
    if (broke && brick.kind === "spring") {
      this.earn("spring");
    }
    return this;
  }

  /** Turns off a brick at this moment without striking it. */
  shielded(cell: number, by: Shield): this {
    this.events.push({ at: this.at, kind: "shielded", cell, by });
    return this;
  }

  /** Is held up by the first hatch's bar it turned off at this moment, the hatches all opening at the last hold. */
  hold(cell: number): this {
    this.holdsLeft--;
    const { at, holdsLeft: left } = this;
    this.events.push({ at, kind: "hold", cell, left });
    if (left === 0) {
      this.closing.push({ at, kind: "hatches-open" });
    }
    return this;
  }

  /** Flies on to a portal's eye's edge, and comes out at the same place in its twin's, flying the same way. */
  teleport(edge: Line, from: number, to: number): this {
    this.flyTo(edge);
    this.x += columnOf(to) - columnOf(from);
    this.y += wallRowOf(to) - wallRowOf(from);
    this.waypoints.push({ at: this.at, x: this.x, y: this.y });
    this.events.push({ at: this.at, kind: "teleport", from, to });
    return this;
  }

  /** Flies on to the bored distance past its last strike, or its release, yawns there, and drops home. */
  bored(): this {
    this.flyFor((this.lastStrike ?? 0) + this.rules.bored - this.at);
    this.events.push({ at: this.at, kind: "bored", x: this.x, y: this.y });
    return this.dropHome();
  }

  /**
   * Is brought home by its guard, and drops home: where it is, after its
   * turns running with no flight between them, or flown on to the longest
   * flight.
   */
  guard(by: Guard): this {
    if (by === "length") {
      this.flyFor(this.rules.longest - this.at);
    } else {
      this.flush();
    }
    const { at, x, y } = this;
    this.events.push({ at, kind: "guard", x, y, by });
    return this.dropHome();
  }

  /** Flies on to the floor, and lands there. */
  land(): this {
    this.flyTo({ y: RADIUS });
    return this.landed();
  }

  /**
   * Returns the round the flight plays: what it came to, counted as it
   * flew, and where the next round starts, the wall it leaves come down by
   * `lowerWall()`, the fuzzball waiting where it landed, the shot hot if
   * the wall jumped.
   */
  round(): Round {
    this.flush();
    const { wall, depth } = this.start;
    const after: Wall = {
      ...wall,
      bricks: wall.bricks.map((brick, cell) =>
        brick === null || this.broken.has(cell)
          ? null
          : { ...brick, hits: sure(this.hits[cell]) },
      ),
    };
    const lowered = lowerWall(after, depth, FIXTURE_WALL_RULES);
    const landing = sure(this.events.at(-1));
    if (landing.kind !== "land") {
      throw new RangeError("A flight fixture never lands.");
    }
    const flight: Flight = {
      track: { ball: 0, role: "player", waypoints: this.waypoints },
      events: this.events,
      held: this.released,
      length: this.at,
      rally: this.rally,
      turns: this.turns,
      marks: this.marks,
      lastStrike: this.lastStrike,
    };
    return {
      flight,
      outcome: {
        rally: this.rally,
        broken: this.broken.size,
        earned: this.kept,
        jumped: lowered.jumped,
        rowsDown: lowered.rowsDown,
        result: isCleared(after, FIXTURE_WALL_RULES)
          ? "cleared"
          : lowered.lost
            ? "lost"
            : "on",
        points:
          this.strikePoints +
          BOUNCE_POINTS * this.kept +
          (lowered.jumped ? JUMP_POINTS : 0),
      },
      next: { wall: lowered.wall, depth, x: landing.x, hot: lowered.jumped },
    };
  }

  /** Earns a floor bounce, kept if it holds fewer than the most. */
  private earn(by: EarnedBy): void {
    const kept = this.held < this.rules.mostBounces;
    if (kept) {
      this.held++;
      this.kept++;
    }
    const { at, held } = this;
    this.events.push({ at, kind: "bounce-earned", by, held, kept });
  }

  /** Swaps its two speeds off a 45° face along x + y = c, or x − y = c, and turns. */
  private swapped(
    alongSum: boolean,
    off: TurnOff,
    cells: readonly number[],
  ): this {
    const { dx, dy } = this;
    [this.dx, this.dy] = alongSum ? [-dy, -dx] : [dy, dx];
    return this.turned(off, cells);
  }

  /** Counts a turn off what met it, at its new heading, and draws a bolt at the turn the rules name while a lock is shut. */
  private turned(off: TurnOff, cells: readonly number[]): this {
    this.turns++;
    const { at, x, y, dx, dy } = this;
    this.events.push({ at, kind: "turn", x, y, dx, dy, off, cells });
    const drawn = this.turns / this.rules.boltTurns;
    if (Number.isInteger(drawn) && this.lockShut(drawn - 1)) {
      this.closing.push({ at, kind: "bolt", drawn });
    }
    return this;
  }

  /** Returns whether a lock in the field has more bolts than were drawn, so one is still shut. */
  private lockShut(drawn: number): boolean {
    const { wall, depth } = this.start;
    return wall.bricks.some(
      (brick, cell) =>
        brick?.kind === "lock" &&
        !this.broken.has(cell) &&
        fieldRowOf(wall, cell) < depth &&
        brick.tint > drawn,
    );
  }

  /** Flies on to a line, setting its middle on it. */
  private flyTo(line: Line): void {
    const t =
      "x" in line ? (line.x - this.x) / this.dx : (line.y - this.y) / this.dy;
    this.flyFor(t);
    if ("x" in line) {
      this.x = line.x;
    } else {
      this.y = line.y;
    }
    sure(this.waypoints.pop());
    this.waypoints.push({ at: this.at, x: this.x, y: this.y });
  }

  /** Flies on for a length along its heading, closing the moment it leaves. */
  private flyFor(t: number): void {
    if (!(t > 0)) {
      throw new RangeError("A flight fixture flies to a place behind it.");
    }
    this.flush();
    this.at += t;
    this.x += this.dx * t;
    this.y += this.dy * t;
    this.waypoints.push({ at: this.at, x: this.x, y: this.y });
  }

  /** Drops straight down to the floor from where it is, and lands. */
  private dropHome(): this {
    this.dx = 0;
    this.dy = -1;
    return this.land();
  }

  /** Lands where it is, on the floor, waiting no nearer a side wall than `SIDE_MARGIN`. */
  private landed(): this {
    const x = clamp(this.x, SIDE_MARGIN, COLUMNS - SIDE_MARGIN);
    this.events.push({ at: this.at, kind: "land", x });
    return this;
  }

  /** Writes the events that close the moment, in their order. */
  private flush(): void {
    this.events.push(
      ...this.closing.sort(
        (a, b) => CLOSING_ORDER[a.kind] - CLOSING_ORDER[b.kind],
      ),
    );
    this.closing = [];
  }
}

/** Returns where a round starts on a field 11 deep, its wall drawn as a picture whose lowest row stands in a field row. */
export function startOn(
  picture: readonly string[],
  lowestRow: number,
  { x = 4.5, hot = false }: { x?: number; hot?: boolean } = {},
): RoundStart {
  return {
    wall: wallFrom(picture, WALL_LEGEND, { lowestRow }),
    depth: 11,
    x,
    hot,
  };
}

/** Returns a fixture flown from a start along an aim, by the rules, as a flier is told to fly it. */
export function flown(
  start: RoundStart,
  aim: Aim,
  fly: (flier: Flier, cell: (column: number, row: number) => number) => Flier,
  rules: FlightRules = FLIGHT_RULES,
): FlightFixture {
  const cell = (column: number, row: number): number =>
    cellAt(start.wall, column, row);
  const round = fly(new Flier(start, aim, rules), cell).round();
  return { start, shot: { aim }, rules, round };
}
