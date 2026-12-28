import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import type { LevelCard } from "@fz/brick-wall/view/rounds_played";
import { JUMP_MS, STEP_MS } from "@fz/brick-wall/view/timing";
import { easeOutCubic } from "@fz/core/math";
import type { FlightEvent } from "../rules/flight/events";
import { WALL_LEGEND } from "../rules/levels/legend";
import { JUMP_POINTS } from "../rules/tuning";
import {
  FLIGHT_FIXTURES,
  type FlightFixture,
} from "../testing/flight_fixtures";
import type { Beat } from "./effects/effects";
import { type PlayOptions, RoundPlay } from "./round_play";
import {
  FRAME_MS,
  HAIR,
  LONG,
  NORMAL,
  ZAPPED,
  loggedBeats,
  loggedEvents,
  offTrack,
  offTracks,
  options,
  placeIn,
  playMs,
  playOnBy,
  playUntilSettled,
  playing,
} from "./testing/round_play_helpers";

const { plain, punch, zap, triple, friend } = FLIGHT_FIXTURES;

/** Plays frames from the wall's rest until a card's wait runs out, and returns how long that took and the card. */
function playUntilOpens(
  play: RoundPlay,
  frame: PlayOptions,
): { ms: number; card: string } {
  for (let played = FRAME_MS; played < 10_000; played += FRAME_MS) {
    const { opens } = play.advance(FRAME_MS, frame);
    if (opens !== null) return { ms: played, card: opens };
  }
  throw new Error("The card never opened.");
}

/** Plays frames for a while, and returns the first card whose wait runs out in them, or null for none. */
function opensWithin(play: RoundPlay, ms: number): LevelCard | null {
  for (let played = 0; played < ms; played += FRAME_MS) {
    const { opens } = play.advance(FRAME_MS, NORMAL);
    if (opens !== null) return opens;
  }
  return null;
}

/** Plays a fixture's round to its rest, then aims and releases another fixture's on the same level's play. */
function playingAfter(first: FlightFixture, second: FlightFixture): RoundPlay {
  const play = playing(first);
  playUntilSettled(play);
  play.aim(second.start);
  play.release(second.round);
  return play;
}

/** Returns a fixture whose round ends with the wall it leaves standing as a picture says. */
function endingOn(
  fixture: FlightFixture,
  rows: readonly string[],
  lowestRow: number,
): FlightFixture {
  const next = {
    ...fixture.round.next,
    wall: wallFrom(rows, WALL_LEGEND, { lowestRow }),
  };
  return { ...fixture, round: { ...fixture.round, next } };
}

describe("RoundPlay, aiming", () => {
  it("aims the round a level starts with", () => {
    const play = new RoundPlay(plain.start);

    expect({
      phase: play.phase,
      start: play.start,
      round: play.round,
      waitingX: play.waitingX,
      wall: play.view.wall,
      wallDrop: play.view.wallDrop,
      balls: play.view.balls,
    }).toEqual({
      phase: "aiming",
      start: plain.start,
      round: null,
      waitingX: plain.start.x,
      wall: plain.start.wall,
      wallDrop: 1,
      balls: [],
    });
  });

  it("plays nothing while a round is aimed", () => {
    const play = new RoundPlay(plain.start);

    const change = play.advance(1000, NORMAL);

    expect([change, play.view.events.latest]).toEqual([
      { settled: null, opens: null },
      0,
    ]);
  });

  it("plays the round released", () => {
    const play = new RoundPlay(plain.start);

    play.release(plain.round);

    expect([play.phase, play.round]).toEqual(["flying", plain.round]);
  });

  it("ignores a round released while another plays", () => {
    const play = playing(plain);

    play.release(punch.round);

    expect(play.round).toBe(plain.round);
  });
});

describe("RoundPlay's skip", () => {
  it("lands the flight at the next frame played", () => {
    const play = playing(triple);
    playOnBy(play, 1);

    play.skip();
    play.advance(FRAME_MS, NORMAL);

    expect({
      phase: play.phase,
      events: loggedEvents(play),
      balls: play.view.balls,
    }).toEqual({
      phase: "settling",
      events: triple.round.flight.events,
      balls: [],
    });
  });

  it("hands on the events it skips with no flourish and the last landing's sound alone", () => {
    const play = playing(triple);
    playOnBy(play, 1);
    const reached = play.view.events.latest;

    play.skip();
    play.advance(FRAME_MS, NORMAL);

    const skipped: (string | null)[] = [];
    play.view.events.forEachSince(reached, ({ effects }) => {
      skipped.push(effects.sound, ...effects.flourishes);
    });
    expect(skipped).toEqual([
      ...Array.from(
        { length: triple.round.flight.events.length - reached - 1 },
        () => null,
      ),
      "land",
    ]);
  });

  it("counts the points of every break it skips", () => {
    const play = playing(zap);

    play.skip();
    play.advance(FRAME_MS, NORMAL);

    expect(play.scored).toBe(zap.round.outcome.points - JUMP_POINTS);
  });

  it("leaves the wall as the flight would", () => {
    const play = playing(zap);

    play.skip();
    play.advance(FRAME_MS, NORMAL);

    expect(play.view.wall.bricks).toEqual(zap.round.next.wall.bricks);
  });

  it("lands a round the rules played whole", () => {
    const play = playing(ZAPPED);
    playOnBy(play, 4.8);

    play.skip();
    play.advance(FRAME_MS, NORMAL);

    expect({ events: loggedEvents(play), wall: play.view.wall }).toEqual({
      events: ZAPPED.round.flight.events,
      wall: ZAPPED.round.next.wall,
    });
  });

  it("waits out a pause", () => {
    const play = playing(plain);

    play.skip();
    play.advance(FRAME_MS, options({ held: true }));

    expect([play.phase, play.view.events.latest]).toEqual(["flying", 0]);
  });

  it("does nothing while a round is aimed", () => {
    const play = new RoundPlay(plain.start);
    play.skip();
    play.release(plain.round);

    play.advance(FRAME_MS, NORMAL);

    expect(play.phase).toBe("flying");
  });
});

describe("RoundPlay's pause", () => {
  it("stops the flight where it is, handing on nothing", () => {
    const play = playing(plain);
    playMs(play, 300);
    const place = placeIn(play, 0);
    const latest = play.view.events.latest;

    playMs(play, 1000, options({ held: true }));

    expect([placeIn(play, 0), play.view.events.latest]).toEqual([
      place,
      latest,
    ]);
  });

  it("goes on from where it stopped", () => {
    const play = playing(plain);
    playMs(play, 300);
    playMs(play, 1000, options({ held: true }));

    playMs(play, 200);

    expect(offTrack(play, plain, 0, 7)).toBeLessThan(HAIR);
  });

  it("stops the count to a long flight's speeding up", () => {
    const play = playing(LONG);
    playMs(play, 7000);
    playMs(play, 5000, options({ held: true }));

    playMs(play, 2000);

    expect(offTrack(play, LONG, 0, 140)).toBeLessThan(HAIR);
  });

  it("stops the wall as it steps", () => {
    const play = playing(plain);
    playOnBy(play, 13);
    play.advance(100, NORMAL);
    const drop = play.view.wallDrop;

    play.advance(100, options({ held: true }));

    expect(play.view.wallDrop).toBe(drop);
  });
});

describe("RoundPlay's settling", () => {
  it.each([
    ["steps the wall down a row", plain, STEP_MS, 1],
    ["jumps the wall", zap, JUMP_MS, 3],
  ])("%s through its ease", (_name, fixture, ms, rowsDown) => {
    const play = playing(fixture);
    playOnBy(play, 20);

    play.advance(ms / 2, NORMAL);

    expect([play.view.wallDrop, play.view.rowsDown]).toEqual([
      easeOutCubic(0.5),
      rowsDown,
    ]);
  });

  it.each([
    ["a step", plain, STEP_MS],
    ["a jump", zap, JUMP_MS],
  ])(
    "brings the wall to rest at the end of %s, and says so",
    (_name, fixture, ms) => {
      const play = playing(fixture);
      playOnBy(play, 20);
      play.advance(ms - 1, NORMAL);

      const change = play.advance(1, NORMAL);

      expect([change.settled, play.view.wall]).toEqual([
        fixture.round,
        fixture.round.next.wall,
      ]);
    },
  );

  it("says the wall came to rest once", () => {
    const play = playing(plain);
    playUntilSettled(play);

    const change = play.advance(FRAME_MS, NORMAL);

    expect(change).toEqual({ settled: null, opens: null });
  });

  it("is still once a lost level's wall has come to rest, only its card waited for", () => {
    const play = playing(FLIGHT_FIXTURES.lost);

    playUntilSettled(play);

    expect(play.phase).toBe("still");
  });

  it("steps the wall at once where motion is unwelcome", () => {
    const play = playing(plain);
    playOnBy(play, 12);

    const change = play.advance(FRAME_MS * 10, options({ motion: false }));

    expect([change.settled, play.view.wall]).toEqual([
      plain.round,
      plain.round.next.wall,
    ]);
  });

  it("leaves a cleared level's wall where it stands", () => {
    const play = playing(FLIGHT_FIXTURES.cleared);
    playOnBy(play, 12);

    const change = play.advance(FRAME_MS * 10, NORMAL);

    expect([change.settled, play.view.rowsDown]).toEqual([
      FLIGHT_FIXTURES.cleared.round,
      0,
    ]);
  });

  it.each<[string, FlightFixture, Beat[]]>([
    ["a step", plain, ["step"]],
    ["a jump", zap, ["jump"]],
    ["a level cleared", FLIGHT_FIXTURES.cleared, ["cleared"]],
    ["a level lost", FLIGHT_FIXTURES.lost, ["step", "lost"]],
    [
      "a level lost with bricks over the danger line too",
      endingOn(FLIGHT_FIXTURES.lost, ["ooo......", "ooo......"], 0),
      ["step", "lost"],
    ],
    [
      "a brick come over the danger line",
      endingOn(plain, ["........2", "o........"], 1),
      ["step", "danger"],
    ],
    [
      "steel over the danger line, which no level needs",
      endingOn(plain, ["#........"], 1),
      ["step"],
    ],
    [
      "a brick come under the danger line, onto the floor's row",
      endingOn(plain, ["o........"], 0),
      ["step", "danger"],
    ],
    [
      "a brick two rows over the floor's",
      endingOn(plain, ["o........"], 2),
      ["step"],
    ],
  ])("sounds the beats of %s", (_name, fixture, beats) => {
    const play = playing(fixture);

    playUntilSettled(play);

    expect(loggedBeats(play)).toEqual(beats);
  });

  it("sounds the step as the flight lands, before the wall moves", () => {
    const play = playing(plain);
    playOnBy(play, 12);

    play.advance(FRAME_MS * 4, NORMAL);

    expect([loggedBeats(play), play.view.wallDrop]).toEqual([["step"], 0]);
  });

  it("aims the next round from where it starts", () => {
    const play = playing(plain);
    playUntilSettled(play);

    play.aim(plain.round.next);

    expect({
      phase: play.phase,
      round: play.round,
      waitingX: play.waitingX,
      wall: play.view.wall,
      wallDrop: play.view.wallDrop,
      rowsDown: play.view.rowsDown,
    }).toEqual({
      phase: "aiming",
      round: null,
      waitingX: plain.round.next.x,
      wall: plain.round.next.wall,
      wallDrop: 1,
      rowsDown: 0,
    });
  });
});

describe("RoundPlay's card", () => {
  it.each([
    ["cleared, with motion", FLIGHT_FIXTURES.cleared, true, 700, "cleared"],
    ["cleared, without", FLIGHT_FIXTURES.cleared, false, FRAME_MS, "cleared"],
    ["lost, with motion", FLIGHT_FIXTURES.lost, true, 800, "result"],
    ["lost, without", FLIGHT_FIXTURES.lost, false, 500, "result"],
  ])(
    "opens the card over a level %s once its wait runs out",
    (_name, fixture, motion, ms, card) => {
      const play = playing(fixture);
      playUntilSettled(play, options({ motion }));

      const opened = playUntilOpens(play, options({ motion }));

      expect(opened).toEqual({ ms, card });
    },
  );

  it("opens the card once", () => {
    const play = playing(FLIGHT_FIXTURES.lost);
    playUntilSettled(play);
    playUntilOpens(play, NORMAL);

    const change = playMs(play, 5000);

    expect(change.opens).toBeNull();
  });

  it("doesn't open for a round that leaves the level on", () => {
    const play = playing(plain);
    playUntilSettled(play);

    expect(opensWithin(play, 5000)).toBeNull();
  });

  it("forgets its wait as another round is aimed", () => {
    const play = playingAfter(FLIGHT_FIXTURES.cleared, plain);

    playUntilSettled(play);

    expect(opensWithin(play, 5000)).toBeNull();
  });

  it.each([-100, Number.NaN])(
    "counts nothing of its wait for a frame of %d ms",
    (deltaMs) => {
      const play = playing(FLIGHT_FIXTURES.lost);
      playUntilSettled(play);
      play.advance(deltaMs, NORMAL);

      const opened = playUntilOpens(play, NORMAL);

      expect(opened.ms).toBe(800);
    },
  );

  it("waits out a pause", () => {
    const play = playing(FLIGHT_FIXTURES.lost);
    playUntilSettled(play);
    playMs(play, 5000, options({ held: true }));

    const opened = playUntilOpens(play, NORMAL);

    expect(opened.ms).toBe(800);
  });
});

describe("RoundPlay's next round", () => {
  it("hands on the next round's events", () => {
    const play = playing(punch);
    playUntilSettled(play);
    const reached = play.view.events.latest;
    play.aim(plain.start);
    play.release(plain.round);

    playUntilSettled(play);

    const events: FlightEvent[] = [];
    play.view.events.forEachSince(reached, ({ event }) => events.push(event));
    expect(events).toEqual(plain.round.flight.events);
  });

  it("puts the next round's fuzzballs in the air", () => {
    const play = playingAfter(triple, friend);

    playOnBy(play, 1);

    expect(play.view.balls.map(({ ball }) => ball)).toEqual([0, 1]);
  });

  it("places the next round's fuzzballs where their tracks have them", () => {
    const play = playingAfter(triple, friend);

    playOnBy(play, 1);

    expect(offTracks(play, friend, 1)).toBeLessThan(HAIR);
  });

  it("has the player's fuzzball in the air again", () => {
    const play = playingAfter(plain, punch);

    playOnBy(play, 1);

    expect(play.waitingX).toBeNull();
  });

  it("counts the next round's eight seconds afresh", () => {
    const play = playing(LONG);
    playMs(play, 9000);
    play.aim(LONG.start);
    play.release(LONG.round);

    playMs(play, 100);

    expect(offTrack(play, LONG, 0, 1.4)).toBeLessThan(HAIR);
  });

  it("eases the next round's wall from where it stands", () => {
    const play = playingAfter(punch, plain);
    playOnBy(play, 20);

    play.advance(STEP_MS / 2, NORMAL);

    expect(play.view.wallDrop).toBe(easeOutCubic(0.5));
  });

  it("brings the next round's wall to rest", () => {
    const play = playingAfter(punch, plain);
    playOnBy(play, 20);

    const change = play.advance(STEP_MS, NORMAL);

    expect(change.settled).toBe(plain.round);
  });

  it("leaves the next round's wall as its round does as its flight ends", () => {
    const play = playingAfter(punch, plain);

    playOnBy(play, plain.round.flight.length - HAIR);

    expect(play.view.wall.bricks).toEqual(plain.round.next.wall.bricks);
  });

  it("ends the next round's flight at its own end, after a longer one", () => {
    const play = playingAfter(LONG, plain);

    playOnBy(play, 20);

    expect(play.phase).toBe("settling");
  });

  it("forgets a skip as another round is aimed", () => {
    const play = playing(plain);
    play.skip();
    play.aim(plain.start);
    play.release(plain.round);

    play.advance(FRAME_MS, NORMAL);

    expect(play.phase).toBe("flying");
  });

  it("forgets a skipped flight's skip once another round is aimed", () => {
    const play = playing(plain);
    play.skip();
    playUntilSettled(play);
    play.aim(plain.start);
    play.release(plain.round);

    play.advance(FRAME_MS, NORMAL);

    expect(play.phase).toBe("flying");
  });

  it("forgets the fuzzballs in the air as another round is aimed", () => {
    const play = playing(triple);
    playOnBy(play, 2);

    play.aim(plain.start);

    expect(play.view.balls).toEqual([]);
  });
});
