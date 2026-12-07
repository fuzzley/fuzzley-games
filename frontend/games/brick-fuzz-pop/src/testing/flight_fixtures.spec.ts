import { COLUMNS, SIDE_MARGIN } from "@fz/brick-wall/rules/field";
import { keysOf } from "@fz/core/records";
import { brickKind } from "../rules/catalog/bricks";
import type { FlightEvent } from "../rules/flight/events";
import {
  BORED,
  JUMP_POINTS,
  LAUNCH_GAP,
  ZAP_DELAY,
  ZAP_HITS,
} from "../rules/tuning";
import type { Wall } from "../rules/wall/wall";
import { FLIGHT_FIXTURES, type FlightFixture } from "./flight_fixtures";
import { orderProblemsOf, trackProblemsOf } from "./flight_invariants";

const NAMES = keysOf(FLIGHT_FIXTURES);

/** An event of a kind. */
type EventOf<K extends FlightEvent["kind"]> = Extract<
  FlightEvent,
  { readonly kind: K }
>;

/** Returns a fixture's events of a kind. */
function eventsOf<K extends FlightEvent["kind"]>(
  fixture: FlightFixture,
  kind: K,
): EventOf<K>[] {
  return fixture.round.flight.events.filter(
    (event): event is EventOf<K> => event.kind === kind,
  );
}

/**
 * Returns the cells of the bricks a zap of the warm-up's patterns, a row's
 * or a column's, reaches on a wall: those standing in its pattern under the
 * ceiling, but its own and those that never break.
 */
function reachOf(
  wall: Wall,
  depth: number,
  standing: readonly (number | null)[],
  { cell, pattern }: EventOf<"zap">,
): number[] {
  const row = (at: number): number => Math.floor(at / COLUMNS);
  return standing.flatMap((hits, other) => {
    const brick = wall.bricks[other];
    const inPattern =
      pattern === "row"
        ? row(other) === row(cell)
        : other % COLUMNS === cell % COLUMNS;
    const reached =
      other !== cell &&
      hits !== null &&
      brick != null &&
      brickKind(brick.kind).hits !== "never" &&
      inPattern &&
      wall.lowestRow + row(other) < depth;
    return reached ? [other] : [];
  });
}

/**
 * Returns what a fixture's events do that the bricks of its start's wall
 * don't allow, replaying its strikes, zaps and breaks on them in order.
 */
function replayProblems({ start, round }: FlightFixture): string[] {
  const { wall, depth } = start;
  const standing = wall.bricks.map((brick) => brick?.hits ?? null);
  const problems: string[] = [];
  for (const event of round.flight.events) {
    if (event.kind === "strike") {
      const had = standing[event.cell];
      if (had == null || event.took + event.left !== had) {
        problems.push(`The strike at ${event.at} finds ${had} hits.`);
      }
      standing[event.cell] = event.left;
    } else if (event.kind === "zap") {
      const reaches = reachOf(wall, depth, standing, event);
      if (reaches.join() !== event.reaches.join()) {
        problems.push(`The zap at ${event.at} reaches ${reaches.join()}.`);
      }
      for (const cell of event.reaches) {
        standing[cell] = Math.max(0, (standing[cell] ?? 0) - ZAP_HITS);
      }
    } else if (event.kind === "break") {
      const kind = wall.bricks[event.cell]?.kind;
      if (kind !== event.brick || standing[event.cell] !== 0) {
        problems.push(`The break at ${event.at} finds ${kind}.`);
      }
      standing[event.cell] = null;
    }
  }
  return problems;
}

describe("FLIGHT_FIXTURES", () => {
  it.each(NAMES)("orders %s's events as a flight does", (name) => {
    const { events } = FLIGHT_FIXTURES[name].round.flight;

    expect(orderProblemsOf(events)).toEqual([]);
  });

  it.each(NAMES)("flies %s's fuzzballs as its events say", (name) => {
    expect(trackProblemsOf(FLIGHT_FIXTURES[name].round.flight)).toEqual([]);
  });

  it.each(NAMES)(
    "plays %s's strikes, zaps and breaks on the bricks its wall holds",
    (name) => {
      expect(replayProblems(FLIGHT_FIXTURES[name])).toEqual([]);
    },
  );

  it("finds a fixture's strike on a cell its wall leaves empty", () => {
    const { plain } = FLIGHT_FIXTURES;
    const events = plain.round.flight.events.map((event) =>
      event.kind === "strike" ? { ...event, cell: 4 } : event,
    );
    const flight = { ...plain.round.flight, events };

    expect(
      replayProblems({ ...plain, round: { ...plain.round, flight } }),
    ).toHaveLength(1);
  });

  it.each(NAMES)("leaves %s's fuzzball waiting off the side walls", (name) => {
    const { x } = FLIGHT_FIXTURES[name].round.next;

    expect([x >= SIDE_MARGIN, x <= COLUMNS - SIDE_MARGIN]).toEqual([
      true,
      true,
    ]);
  });

  it("wears a tough brick with a plain shot, and steps the wall", () => {
    const { outcome, next } = FLIGHT_FIXTURES.plain.round;

    expect([outcome, next.wall.bricks[8]?.hits]).toEqual([
      {
        broken: 0,
        points: 0,
        rowsDown: 1,
        jumped: false,
        freed: 0,
        result: "on",
      },
      1,
    ]);
  });

  it("punches through a brick unturned, then turns off a tough one", () => {
    const { events } = FLIGHT_FIXTURES.punch.round.flight;
    const [first] = eventsOf(FLIGHT_FIXTURES.punch, "strike");
    const atFirst = events.filter(({ at }) => at === first?.at);

    expect(atFirst.map(({ kind }) => kind)).toEqual(["strike", "break"]);
  });

  it("punches through three bricks to the ceiling, a charge for each", () => {
    const fixture = FLIGHT_FIXTURES.punchThrough;
    const charges = eventsOf(fixture, "strike").map(({ charge }) => charge);
    const offs = eventsOf(fixture, "turn").map(({ off }) => off);

    expect([charges, offs]).toEqual([
      [4, 3, 2],
      ["side", "ceiling", "side"],
    ]);
  });

  it("lands a zap half a unit after the break that set it off", () => {
    const [zapper] = eventsOf(FLIGHT_FIXTURES.zap, "break");
    const [landed] = eventsOf(FLIGHT_FIXTURES.zap, "zap");

    expect(Number(landed?.at) - Number(zapper?.at)).toBeCloseTo(ZAP_DELAY, 12);
  });

  it("jumps the wall once the zap leaves nothing under the jump line", () => {
    const { outcome, next } = FLIGHT_FIXTURES.zap.round;

    expect([outcome, next.boon]).toEqual([
      {
        broken: 4,
        points: 30 + 10 + 20 + 10 + JUMP_POINTS,
        rowsDown: 3,
        jumped: true,
        freed: 0,
        result: "on",
      },
      "hot",
    ]);
  });

  it("zaps a column as far as the ceiling", () => {
    const { bricks } = FLIGHT_FIXTURES.columnZap.round.next.wall;

    expect([bricks[53]?.hits, bricks[62]?.hits]).toEqual([1, 1]);
  });

  it("lands a hot shot at its first touch of the floor, its charge whole", () => {
    const fixture = FLIGHT_FIXTURES.hotShot;
    const offs = eventsOf(fixture, "turn").map(({ off }) => off);
    const strikes = eventsOf(fixture, "strike").map(
      ({ charge, earthed }) => [charge, earthed] as const,
    );

    expect([offs, strikes]).toEqual([
      ["side", "face"],
      [
        [5, false],
        [5, false],
      ],
    ]);
  });

  it("sinks the steel the hot shot's step brings to the floor", () => {
    expect(FLIGHT_FIXTURES.hotShot.round.next.wall.bricks[1]).toBeNull();
  });

  it("sends a triple shot's mates out behind the player's fuzzball", () => {
    const launches = eventsOf(FLIGHT_FIXTURES.triple, "launch");

    expect(launches.map(({ at, role }) => [at, role])).toEqual([
      [0, "player"],
      [LAUNCH_GAP, "mate"],
      [2 * LAUNCH_GAP, "mate"],
    ]);
  });

  it("sends a friend out behind, plain, in its ink", () => {
    const fixture = FLIGHT_FIXTURES.friend;
    const [, behind] = eventsOf(fixture, "launch");

    expect([behind?.at, behind?.role, behind?.charge]).toEqual([
      LAUNCH_GAP,
      "friend",
      0,
    ]);
    expect(fixture.start.crew.friends).toEqual([2]);
  });

  it("yawns at the bored distance, and drops straight to the floor", () => {
    const [yawn] = eventsOf(FLIGHT_FIXTURES.bored, "yawn");
    const [landed] = eventsOf(FLIGHT_FIXTURES.bored, "land");

    expect(Math.abs(Number(yawn?.at) - BORED)).toBeLessThan(1e-9);
    expect(landed?.x).toBe(yawn?.x);
  });

  it("takes no hit off steel with a bored fuzzball's strike", () => {
    const [onSteel] = eventsOf(FLIGHT_FIXTURES.bored, "strike");

    expect([onSteel?.took, onSteel?.earthed]).toEqual([0, false]);
  });

  it.each([
    ["cleared", "cleared", 0],
    ["lost", "lost", 1],
  ] as const)("ends the level in %s as %s", (name, result, rowsDown) => {
    const { outcome, next } = FLIGHT_FIXTURES[name].round;

    expect([outcome.result, outcome.rowsDown, next.boon]).toEqual([
      result,
      rowsDown,
      null,
    ]);
  });
});
