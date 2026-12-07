import { RADIUS } from "@fz/brick-wall/rules/field";
import type { Waypoint } from "@fz/brick-wall/rules/track";
import { playFor } from "@fz/core/testing";
import type { BallRole, BallTrack, FlightEvent } from "../rules/flight/events";
import { JUMP_POINTS } from "../rules/tuning";
import {
  FLIGHT_FIXTURES,
  type FlightFixture,
} from "../testing/flight_fixtures";
import {
  FLIGHT_PACE,
  type FlightPace,
  type FlightSpeed,
  type PlayOptions,
} from "./round_play";
import {
  FRAME_MS,
  HAIR,
  LONG,
  NORMAL,
  ballOf,
  flownAlong,
  launchFrom,
  loggedEvents,
  loggedSounds,
  offPlace,
  offTrack,
  offTracks,
  options,
  pathThrough,
  placeIn,
  playMs,
  playOnBy,
  playUntilLanded,
  playUntilSettled,
  playing,
} from "./testing/round_play_helpers";

const { plain, punch, zap, columnZap, hotShot, triple, friend, bored } =
  FLIGHT_FIXTURES;

/** Returns a fixture whose flight has more events, put in its order by their moments. */
function withEvents(
  fixture: FlightFixture,
  more: readonly FlightEvent[],
): FlightFixture {
  const events = [...fixture.round.flight.events, ...more].sort(
    (a, b) => a.at - b.at,
  );
  const flight = { ...fixture.round.flight, events };
  return { ...fixture, round: { ...fixture.round, flight } };
}

/**
 * Returns a flight in which the player's fuzzball flies straight up and back,
 * 9.5 units, while another launched behind it goes half as high and lands
 * first.
 */
function landingFirst(role: BallRole): FlightFixture {
  const alone = flownAlong(
    pathThrough([
      [4.5, 5],
      [4.5, RADIUS],
    ]),
  );
  const other: Waypoint[] = [
    { at: 0.7, x: 4.5, y: RADIUS },
    { at: 2.45, x: 4.5, y: 2 },
    { at: 4.2, x: 4.5, y: RADIUS },
  ];
  const [launch, landing] = alone.round.flight.events;
  if (launch === undefined || landing === undefined)
    throw new Error("No flight.");
  const flight = {
    ...alone.round.flight,
    events: [
      launch,
      launchFrom({ at: 0.7, x: 4.5, y: RADIUS }, 1, role),
      { at: 4.2, kind: "land", ball: 1, x: 4.5 },
      landing,
    ] satisfies FlightEvent[],
    tracks: [
      ...alone.round.flight.tracks,
      { ball: 1, role, waypoints: other },
    ] satisfies BallTrack[],
  };
  return { ...alone, round: { ...alone.round, flight } };
}

/**
 * The plain shot, with two bricks of the wall's top made up for the view
 * to break after its strike, a unit apart.
 */
const BREAKING_ON: FlightFixture = withEvents(plain, [
  {
    at: 7.5,
    kind: "break",
    cell: 36,
    brick: "brick",
    by: "zap",
    streak: 1,
    points: 10,
  },
  {
    at: 8.5,
    kind: "break",
    cell: 37,
    brick: "brick",
    by: "zap",
    streak: 2,
    points: 10,
  },
]);

/** The moment {@link RIPPLING}'s zap ripples on to, half a unit past the plain shot's landing. */
const RIPPLED_AT = plain.round.flight.length + 0.5;

/**
 * The plain shot, with a zap made up for the view rippling on past its
 * landing, which its length reaches: it breaks the brick at the other end
 * of the row and frees a friend, as a cage would, and the round leaves the
 * wall without it.
 */
const RIPPLING: FlightFixture = (() => {
  const { round, ...fixture } = withEvents(plain, [
    { at: RIPPLED_AT, kind: "zap", cell: 8, pattern: "row", reaches: [0] },
    {
      at: RIPPLED_AT,
      kind: "break",
      cell: 0,
      brick: "brick",
      by: "zap",
      streak: 1,
      points: 10,
    },
    { at: RIPPLED_AT, kind: "free", cell: 0, ink: 3 },
  ]);
  const { wall } = round.next;
  const bricks = wall.bricks.map((brick, cell) => (cell === 0 ? null : brick));
  return {
    ...fixture,
    round: {
      ...round,
      flight: { ...round.flight, length: RIPPLED_AT },
      next: { ...round.next, wall: { ...wall, bricks } },
    },
  };
})();

/** How long {@link LONG} flies at Normal, in milliseconds, not sped up. */
const LONG_MS = (LONG.round.flight.length / 14) * 1000;

describe("RoundPlay's flight", () => {
  it.each<[FlightSpeed, string, boolean, number]>([
    ["normal", "off", false, 14],
    ["fast", "off", false, 22],
    ["normal", "on", true, 56],
    ["fast", "on", true, 88],
  ])(
    "flies at %s, fast-forward %s, %i units a second",
    (speed, _, fast, unitsPerSecond) => {
      const play = playing(bored);

      playMs(play, 100, options({ speed, fast }));

      expect(offTrack(play, bored, 0, unitsPerSecond / 10)).toBeLessThan(HAIR);
    },
  );

  it.each([
    ["in frames of 25 ms", 25],
    ["in frames of 300 ms, one of them across the eighth second", 300],
  ])("doubles its speed once eight seconds old, %s", (_frames, frameMs) => {
    const play = playing(LONG);

    playMs(play, 9000, NORMAL, frameMs);

    expect(offTrack(play, LONG, 0, 140)).toBeLessThan(HAIR);
  });

  it("goes on at the speed the settings change to", () => {
    const play = playing(bored);
    playMs(play, 100, options({ speed: "normal" }));

    playMs(play, 100, options({ speed: "fast" }));

    expect(offTrack(play, bored, 0, 1.4 + 2.2)).toBeLessThan(HAIR);
  });

  it("keeps its speed past eight seconds where the settings say", () => {
    const play = playing(LONG);

    playMs(play, 9000, options({ speedUp: false }));

    expect(offTrack(play, LONG, 0, 126)).toBeLessThan(HAIR);
  });

  it("plays a 70-second flight for as long, frame by frame", () => {
    const play = playing(LONG);
    const still = options({ speedUp: false, motion: false });
    playFor(
      { tick: (ms: number, frame: PlayOptions) => play.advance(ms, frame) },
      LONG_MS - 100,
      still,
    );
    const flying = play.phase;

    const landed = play.advance(200, still);

    expect([flying, landed.settled]).toEqual(["flying", LONG.round]);
  });

  it("speeds a 70-second flight up to land in 39 seconds", () => {
    const play = playing(LONG);

    const ms = playUntilSettled(play, options({ motion: false }), 50);

    const sped = 8000 + ((LONG.round.flight.length - 112) / 28) * 1000;
    expect(ms).toBe(Math.ceil(sped / 50) * 50);
  });

  it.each([30, 60, 144])(
    "reaches the same events in a second at %i frames a second",
    (rate) => {
      const play = playing(triple);

      playMs(play, 1000, NORMAL, 1000 / rate);

      expect(loggedEvents(play)).toEqual(
        triple.round.flight.events.filter(({ at }) => at <= 14),
      );
    },
  );

  it.each([30, 60, 144])(
    "has its fuzzballs where their tracks have them a second in at %i frames a second",
    (rate) => {
      const play = playing(triple);

      playMs(play, 1000, NORMAL, 1000 / rate);

      expect(offTracks(play, triple, 14)).toBeLessThan(HAIR);
    },
  );

  it("hands on the events reached, and no more", () => {
    const play = playing(plain);

    playOnBy(play, 6);

    expect(loggedEvents(play)).toEqual(
      plain.round.flight.events.filter(({ at }) => at <= 6),
    );
  });

  it("hands on every event once, in order, as the flight lands", () => {
    const play = playing(triple);

    playUntilSettled(play);

    expect(loggedEvents(play)).toEqual(triple.round.flight.events);
  });

  it("says what each event calls for, read in the flight's order", () => {
    const play = playing(plain);

    playUntilSettled(play);

    expect(loggedSounds(play)).toEqual([
      "release",
      "knock",
      null,
      "strike",
      "land",
    ]);
  });

  it("sounds a boon's release for a round that starts with one", () => {
    const play = playing(hotShot);

    play.advance(FRAME_MS, NORMAL);

    expect(loggedSounds(play)).toEqual(["boon"]);
  });

  it.each([
    [
      "a boon's release for a later round that starts with one",
      plain,
      hotShot,
      "boon",
    ],
    [
      "a plain release for a round after one that started with a boon",
      hotShot,
      plain,
      "release",
    ],
  ])("sounds %s", (_name, first, second, sound) => {
    const play = playing(first);
    playUntilSettled(play);
    const since = play.view.events.latest;
    play.aim(second.start);
    play.release(second.round);

    play.advance(FRAME_MS, NORMAL);

    expect(loggedSounds(play, since)).toEqual([sound]);
  });

  it.each<[string, Partial<FlightPace>, boolean, number]>([
    [
      "7 units a second",
      { unitsPerSecond: { normal: 7, fast: 11 } },
      false,
      1.4,
    ],
    ["fast-forward twice as fast", { fastForward: 2 }, true, 5.6],
    ["sped up after 0.1 s", { longFlightMs: 100 }, false, 4.2],
    [
      "sped up 3 times after 0.1 s",
      { longFlightMs: 100, longFlightSpeedUp: 3 },
      false,
      5.6,
    ],
  ])("plays at the pace it is handed, %s", (_name, tuned, fast, units) => {
    const play = playing(LONG);
    const pace = { ...FLIGHT_PACE, ...tuned };

    playMs(play, 200, options({ pace, fast }));

    expect(offTrack(play, LONG, 0, units)).toBeLessThan(HAIR);
  });

  it("plays on past the last landing to the moment a zap ripples on to", () => {
    const play = playing(RIPPLING);

    playOnBy(play, RIPPLED_AT - 0.25);

    expect([play.phase, play.view.balls]).toEqual(["flying", []]);
  });

  it("hands on the events that ripple on past the last landing", () => {
    const play = playing(RIPPLING);

    playUntilLanded(play);

    expect(loggedEvents(play)).toEqual(RIPPLING.round.flight.events);
  });

  it("skips to the end of a zap that ripples on past the last landing", () => {
    const play = playing(RIPPLING);
    play.skip();

    play.advance(FRAME_MS, NORMAL);

    expect(loggedEvents(play)).toEqual(RIPPLING.round.flight.events);
  });

  it.each([0, -FRAME_MS, Number.NaN])(
    "plays no time for a frame of %d ms",
    (ms) => {
      const play = playing(plain);

      play.advance(ms, NORMAL);

      expect(placeIn(play, 0)).toEqual({ x: 4.5, y: RADIUS });
    },
  );

  it.each([
    [1, [0, 1]],
    [6.2, [0, 1, 2]],
    [13, [1, 2]],
  ])("puts in the air at %f units the fuzzballs %j", (units, balls) => {
    const play = playing(triple);

    playOnBy(play, units);

    expect(play.view.balls.map(({ ball }) => ball)).toEqual(balls);
  });

  it.each([1, 3, 6.2, 6.5, 9, 12.5])(
    "places each fuzzball where its track has it at %f units",
    (units) => {
      const play = playing(triple);
      playOnBy(play, units / 2);

      playOnBy(play, units / 2);

      expect(offTracks(play, triple, units)).toBeLessThan(HAIR);
    },
  );

  it.each([
    [2.75, { x: 2, y: 3 }],
    [3.75, { x: 2, y: 2 }],
  ])(
    "places a fuzzball through a portal at its far side from the moment it passes, at %f units",
    (units, place) => {
      const portal = flownAlong([
        { at: 0, x: 4.5, y: RADIUS },
        { at: 2.75, x: 4.5, y: 3 },
        { at: 2.75, x: 2, y: 3 },
        { at: 5.5, x: 2, y: RADIUS },
      ]);
      const play = playing(portal);

      playOnBy(play, units);

      expect(offPlace(play, 0, place)).toBeLessThan(HAIR);
    },
  );

  it("carries a fuzzball's charge, and whether it is a hot shot", () => {
    const play = playing(hotShot);

    playOnBy(play, 1);

    expect(ballOf(play, 0)).toMatchObject({ charge: 5, hot: true });
  });

  it("carries the charge a strike leaves a fuzzball", () => {
    const play = playing(friend);
    playOnBy(play, 1);
    const launched = ballOf(play, 0)?.charge;

    playOnBy(play, 7);

    expect([launched, ballOf(play, 0)?.charge]).toEqual([1, 0]);
  });

  it("charges a fuzzball to the most as a wool brick recharges it", () => {
    const play = playing(
      withEvents(plain, [{ at: 6.5, kind: "recharge", ball: 0, cell: 8 }]),
    );

    playOnBy(play, 7);

    expect(ballOf(play, 0)?.charge).toBe(5);
  });

  it("names each fuzzball's role", () => {
    const play = playing(triple);

    playOnBy(play, 2);

    expect(play.view.balls.map(({ role }) => role)).toEqual([
      "player",
      "mate",
      "mate",
    ]);
  });

  it.each([
    [6, null],
    [13, friend.round.next.x],
  ])(
    "has the player's fuzzball wait, at %f units, at %s",
    (units, waitingX) => {
      const play = playing(friend);

      playOnBy(play, units);

      expect(play.waitingX).toBe(waitingX);
    },
  );

  it.each<BallRole>(["mate", "friend", "split"])(
    "keeps the player's fuzzball in the air while a %s lands first",
    (role) => {
      const play = playing(landingFirst(role));

      playOnBy(play, 5);

      expect(play.waitingX).toBeNull();
    },
  );

  it("counts the points of the breaks it has reached, and no more", () => {
    const play = playing(BREAKING_ON);

    playOnBy(play, 8);

    expect(play.scored).toBe(10);
  });

  it("counts every break's points once the flight has landed", () => {
    const play = playing(zap);

    playUntilLanded(play);

    expect(play.scored).toBe(zap.round.outcome.points - JUMP_POINTS);
  });

  it("counts none once the next round is aimed", () => {
    const play = playing(BREAKING_ON);
    playUntilSettled(play);

    play.aim(plain.start);

    expect(play.scored).toBe(0);
  });

  it("hands each frame the same view", () => {
    const play = playing(plain);
    const { view } = play;

    play.advance(FRAME_MS, NORMAL);

    expect(play.view).toBe(view);
  });

  it("hands each frame the same change", () => {
    const play = playing(plain);
    const change = play.advance(FRAME_MS, NORMAL);

    const next = play.advance(FRAME_MS, NORMAL);

    expect(next).toBe(change);
  });
});

describe("RoundPlay's wall", () => {
  it("shows the wall the round starts with until its flight reaches a brick", () => {
    const play = playing(plain);

    playOnBy(play, 6);

    expect(play.view.wall.bricks).toEqual(plain.start.wall.bricks);
  });

  it("hands over another wall as a frame changes a brick", () => {
    const play = playing(plain);
    playOnBy(play, 6);
    const before = play.view.wall;

    playOnBy(play, 1);

    expect(play.view.wall).not.toBe(before);
  });

  it("hands over the same wall for a frame that changes no brick", () => {
    const play = playing(plain);
    playOnBy(play, 7);
    const before = play.view.wall;

    playOnBy(play, 0.5);

    expect(play.view.wall).toBe(before);
  });

  it("hands over another wall as a later frame changes one", () => {
    const play = playing(BREAKING_ON);
    playOnBy(play, 7);
    playOnBy(play, 1);
    const broken = play.view.wall;

    playOnBy(play, 1);

    expect(play.view.wall).not.toBe(broken);
  });

  it("hands over another wall for a frame that changes two bricks", () => {
    const play = playing(BREAKING_ON);
    playOnBy(play, 7);
    const struck = play.view.wall;

    playOnBy(play, 2);

    expect(play.view.wall).not.toBe(struck);
  });

  it("keeps each change to the wall as later frames change it", () => {
    const play = playing(BREAKING_ON);
    playOnBy(play, 7);
    playOnBy(play, 1);

    playOnBy(play, 1);

    const { bricks } = play.view.wall;
    expect([bricks[8]?.hits, bricks[36], bricks[37]]).toEqual([1, null, null]);
  });

  it("stands the wall still while the flight plays", () => {
    const play = playing(plain);

    playOnBy(play, 7);

    expect(play.view.wallDrop).toBe(1);
  });

  it("wears a struck brick to the hits the strike leaves it", () => {
    const play = playing(plain);

    playOnBy(play, 7);

    expect(play.view.wall.bricks[8]?.hits).toBe(1);
  });

  it("takes a broken brick away as it breaks", () => {
    const play = playing(punch);

    playOnBy(play, 6.5);

    expect(play.view.wall.bricks[8]).toBeNull();
  });

  it("takes a zap's hits off each brick it reaches as it lands", () => {
    const play = playing(columnZap);
    playOnBy(play, 6.5);
    const before = play.view.wall.bricks[53]?.hits;

    playOnBy(play, 0.5);

    expect([before, play.view.wall.bricks[53]?.hits]).toEqual([3, 1]);
  });

  it("leaves a cell empty that a strike or a zap reaches after its brick broke", () => {
    const play = playing(
      withEvents(punch, [
        {
          at: 6.5,
          kind: "strike",
          ball: 0,
          cell: 8,
          took: 1,
          left: 1,
          charge: 0,
          earthed: false,
        },
        { at: 6.6, kind: "zap", cell: 17, pattern: "row", reaches: [8, 4] },
      ]),
    );

    playOnBy(play, 7);

    expect([play.view.wall.bricks[8], play.view.wall.bricks[4]]).toEqual([
      null,
      null,
    ]);
  });

  it.each(
    Object.entries(FLIGHT_FIXTURES).filter(
      ([name, { round }]) => name !== "hotShot" && round.outcome.rowsDown > 0,
    ),
  )(
    "leaves the wall as its round does as its flight ends: %s",
    (_name, fixture) => {
      const play = playing(fixture);

      playOnBy(play, fixture.round.flight.length - HAIR);

      expect(play.view.wall.bricks).toEqual(fixture.round.next.wall.bricks);
    },
  );

  it("hands over the wall the round leaves as its flight ends, to come down to from where it stood", () => {
    const play = playing(hotShot);

    playUntilLanded(play);

    expect({
      wall: play.view.wall,
      wallDrop: play.view.wallDrop,
      rowsDown: play.view.rowsDown,
    }).toEqual({
      wall: hotShot.round.next.wall,
      wallDrop: 0,
      rowsDown: hotShot.round.outcome.rowsDown,
    });
  });

  it("stands the wall the round leaves still once it comes to rest", () => {
    const play = playing(hotShot);

    playUntilSettled(play);

    expect({
      wall: play.view.wall,
      wallDrop: play.view.wallDrop,
      rowsDown: play.view.rowsDown,
    }).toEqual({ wall: hotShot.round.next.wall, wallDrop: 1, rowsDown: 0 });
  });

  it("shows the wall's rows and its place as the round starts while it flies", () => {
    const play = playing(plain);

    playOnBy(play, 7);

    const { rows, lowestRow } = play.view.wall;
    expect({ rows, lowestRow }).toEqual({
      rows: plain.start.wall.rows,
      lowestRow: plain.start.wall.lowestRow,
    });
  });

  it("leaves the wall the round started with as it was", () => {
    const play = playing(plain);

    playUntilSettled(play);

    expect(plain.start.wall.bricks[8]?.hits).toBe(2);
  });

  it("starts each round from its own wall", () => {
    const play = playing(plain);
    playUntilSettled(play);
    play.aim(punch.start);

    play.release(punch.round);
    playOnBy(play, 1);

    expect(play.view.wall.bricks).toEqual(punch.start.wall.bricks);
  });
});
