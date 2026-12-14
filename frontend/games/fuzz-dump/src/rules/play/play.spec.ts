import { gameOn } from "../../testing/game_on";
import {
  type ReplayEvent,
  type TimedCommand,
  at,
  replay,
  stepsOf,
} from "../../testing/replay";
import type { Clump } from "../clumps/clump";
import { entryOf } from "../game/arrival";
import { newGame } from "../game/game";
import { PINNED_TIMING, type Timing } from "../timing";
import type { Command } from "./commands";
import type { LoggedEvent, PlayEvent } from "./events";
import type { FieldSteer } from "./field";
import { type FuzzDumpPlay, playOf, startPlay } from "./play";
import { stepOf } from "./steps";

/** A tee lying on the floor in columns 3 to 5. */
const ON_FLOOR: Clump = { shape: "tee", turn: 0, at: { x: 2, y: 14 } };

/** A frame's steering that asks nothing. */
const NO_COMMANDS: FieldSteer = { commands: [] };

/** Returns a list of what a play hands on, and the hearer that adds to it. */
function hearer(): {
  heard: { at: number; event: PlayEvent }[];
  hear: (logged: Readonly<LoggedEvent>) => void;
} {
  const heard: { at: number; event: PlayEvent }[] = [];
  return {
    heard,
    hear: ({ at, event }) => {
      heard.push({ at, event });
    },
  };
}

describe("FuzzDumpPlay", () => {
  it("moves the field on a step for each millisecond a frame takes", () => {
    const play = startPlay(1, PINNED_TIMING);

    play.advance(40, NO_COMMANDS, () => undefined);
    play.advance(25, NO_COMMANDS, () => undefined);

    expect(play.field.now).toBe(65);
  });

  it("hands on each of the field's events once, oldest first, with the step it happened at", () => {
    const play = startPlay(1, PINNED_TIMING);
    const { heard, hear } = hearer();
    play.advance(16, NO_COMMANDS, () => undefined);
    play.field.events.add(stepOf(3), { type: "moved", by: 1 });
    play.field.events.add(stepOf(5), { type: "refused" });

    play.advance(16, NO_COMMANDS, hear);
    play.advance(16, NO_COMMANDS, hear);

    expect(heard).toEqual([
      { at: 3, event: { type: "moved", by: 1 } },
      { at: 5, event: { type: "refused" } },
    ]);
  });

  it("takes a frame's commands at its first step, before its millisecond plays", () => {
    const play = startPlay(1, PINNED_TIMING);
    const { heard, hear } = hearer();
    play.advance(16, NO_COMMANDS, () => undefined);

    play.advance(16, { commands: [{ type: "move", by: -1 }] }, hear);

    expect(heard).toEqual([{ at: 16, event: { type: "moved", by: -1 } }]);
  });

  it("keeps the commands of a frame too short for a step for the next frame's first step", () => {
    const play = startPlay(1, PINNED_TIMING);
    const { heard, hear } = hearer();
    play.advance(0.5, { commands: [{ type: "move", by: -1 }] }, hear);

    play.advance(16, { commands: [{ type: "move", by: -1 }] }, hear);

    expect(heard.slice(1)).toEqual([
      { at: 0, event: { type: "moved", by: -1 } },
      { at: 0, event: { type: "moved", by: -1 } },
    ]);
  });

  it("begins at the game's first step, the pile at rest, its first clump coming in", () => {
    const { clump } = newGame(7);
    const play = startPlay(7, PINNED_TIMING);
    const { heard, hear } = hearer();

    play.advance(0, NO_COMMANDS, hear);

    expect({
      now: play.field.now,
      busyUntil: play.field.busyUntil,
      heard,
    }).toEqual({
      now: 0,
      busyUntil: 0,
      heard: [
        {
          at: 0,
          event: { type: "arrived", shape: clump?.shape, fromPocket: false },
        },
      ],
    });
  });
});

describe("a game played on", () => {
  /** The commands a player gives in turn, one every 400 ms, which every frame of the specs below starts at. */
  const TURNS_OF_PLAY: readonly Command[] = [
    { type: "move", by: -1 },
    { type: "turn", way: 1 },
    { type: "hold", way: "down" },
    { type: "letGo", way: "down" },
    { type: "hold", way: "right" },
    { type: "letGo", way: "right" },
    { type: "drop" },
    { type: "pocket" },
    { type: "turn", way: -1 },
    { type: "shake" },
    { type: "moveTo", column: 0 },
    { type: "drop" },
  ];

  /** A game's worth of those commands, which seed 3 plays to its end. */
  const COMMANDS = Array.from({ length: 75 }, (_, i) =>
    at(i * 400, TURNS_OF_PLAY[i % TURNS_OF_PLAY.length] ?? { type: "drop" }),
  );

  it.each([16, 50, 100])(
    "plays to the same end, event for event, in frames of %i ms as in frames of 1",
    (frameMs) => {
      const inSteps = replay(newGame(3), COMMANDS, 30_000);

      const inFrames = replay(newGame(3), COMMANDS, 30_000, frameMs);

      expect({
        ends: stepsOf(inSteps.events, "over").length,
        game: inFrames.field.game,
        events: inFrames.events,
      }).toEqual({
        ends: 1,
        game: inSteps.field.game,
        events: inSteps.events,
      });
    },
  );
});

describe("a game played by a timing", () => {
  /** A tee as it comes in, in columns 4 to 6 of the sky. */
  const TEE = entryOf("tee");

  /** A tee in columns 6 to 8 of the sky, with 5 columns of room to its left. */
  const AT_RIGHT: Clump = { shape: "tee", turn: 0, at: { x: 5, y: 0 } };

  /** A tee lying on the floor in columns 3 to 5. */
  const ON_FLOOR: Clump = { shape: "tee", turn: 0, at: { x: 2, y: 14 } };

  /** Returns a play of a game on an empty tray, with a clump in play, by a timing. */
  function playWith(
    clump: Clump,
    timing: Timing = PINNED_TIMING,
  ): FuzzDumpPlay {
    return playOf(gameOn([], clump), timing);
  }

  /**
   * Plays a play on a step at a time until it reaches a step, handing it
   * each command at the step given for it, and returns what it heard.
   */
  function playUntil(
    play: FuzzDumpPlay,
    until: number,
    commands: readonly TimedCommand[] = [],
  ): ReplayEvent[] {
    const { heard, hear } = hearer();
    while (play.field.now < until) {
      const { now } = play.field;
      const handed = commands
        .filter(({ at: step }) => step === now)
        .map(({ command }) => command);
      play.advance(1, { commands: handed }, hear);
    }
    return heard;
  }

  /** Returns the steps the clump fell a row at, by itself or moved down, as a play heard them. */
  function fallsOf(
    events: readonly ReplayEvent[],
    byItself: boolean,
  ): readonly number[] {
    return events
      .filter(
        ({ event }) =>
          event.type === "stepped" && (event.byItself === true) === byItself,
      )
      .map(({ at: step }) => step);
  }

  /** Returns each rest a play heard, as its step and the step the pile is busy until. */
  function restsOf(
    events: readonly ReplayEvent[],
  ): readonly (readonly [number, number])[] {
    return events.flatMap(({ event }) =>
      event.type === "rested" ? [[event.at, event.busyUntil] as const] : [],
    );
  }

  /** Returns the timing each rest a play heard was logged with. */
  function timingsOf(
    events: readonly ReplayEvent[],
  ): readonly (Timing | undefined)[] {
    return events.flatMap(({ event }) =>
      event.type === "rested" ? [event.timing] : [],
    );
  }

  it("lets the clump fall by the fall table of the timing the game starts with", () => {
    const play = startPlay(1, { ...PINNED_TIMING, fallMsByLevel: [300] });

    const heard = playUntil(play, 1000);

    expect(fallsOf(heard, true)).toEqual([300, 600, 900]);
  });

  it("lets the clump fall by a timing handed to the play from its next step", () => {
    const play = startPlay(1, PINNED_TIMING);
    const before = playUntil(play, 200);

    play.tune({ ...PINNED_TIMING, fallMsByLevel: [50] });
    const after = playUntil(play, 400);

    expect(fallsOf([...before, ...after], true)).toEqual([201, 251, 301, 351]);
  });

  it("repeats a held Left by a timing handed to the play from its next step", () => {
    const play = playWith(AT_RIGHT);
    const before = playUntil(play, 100, [at(0, { type: "hold", way: "left" })]);

    play.tune({ ...PINNED_TIMING, keyDelayMs: 120, keyRepeatMs: 10 });
    const after = playUntil(play, 200);

    expect(stepsOf([...before, ...after], "moved")).toEqual([
      0, 120, 130, 140, 150,
    ]);
  });

  it("keeps the pile busy by a timing handed to the play from its next rest", () => {
    const play = playWith(TEE);
    const before = playUntil(play, 100, [at(0, { type: "drop" })]);

    play.tune({ ...PINNED_TIMING, entryMs: 400 });
    const after = playUntil(play, 101, [at(100, { type: "drop" })]);

    expect(restsOf([...before, ...after])).toEqual([
      [0, 90],
      [100, 500],
    ]);
  });

  it("logs each rest with the timing that kept the pile busy, the one handed to the play since the rest before", () => {
    const tuned = { ...PINNED_TIMING, entryMs: 400 };
    const play = playWith(TEE);
    const before = playUntil(play, 100, [at(0, { type: "drop" })]);

    play.tune(tuned);
    const after = playUntil(play, 101, [at(100, { type: "drop" })]);

    expect(timingsOf([...before, ...after])).toEqual([PINNED_TIMING, tuned]);
  });

  it("plays out a rest under way by the beats it was reckoned by, whatever timing comes", () => {
    const play = playWith(TEE);
    playUntil(play, 50, [at(0, { type: "drop" })]);

    play.tune({ ...PINNED_TIMING, entryMs: 400 });
    playUntil(play, 51);

    expect(play.field.busyUntil).toBe(90);
  });

  it("brings a clump on the pile to rest by the timing's settle", () => {
    const play = playWith(ON_FLOOR, { ...PINNED_TIMING, settleMs: 150 });

    const heard = playUntil(play, 200);

    expect(stepsOf(heard, "rested")).toEqual([150]);
  });

  it("starts a settle again only as often as the timing lets it", () => {
    const play = playWith(ON_FLOOR, { ...PINNED_TIMING, settleRestarts: 1 });

    const heard = playUntil(play, 800, [
      at(100, { type: "move", by: -1 }),
      at(200, { type: "move", by: 1 }),
    ]);

    expect(stepsOf(heard, "rested")).toEqual([600]);
  });

  it("moves the clump down by the timing's soft row while Move down is held", () => {
    const play = playWith(TEE, { ...PINNED_TIMING, softRowMs: 10 });

    const heard = playUntil(play, 35, [at(0, { type: "hold", way: "down" })]);

    expect(fallsOf(heard, false)).toEqual([0, 10, 20, 30]);
  });

  it("takes at most the steps a frame of the timing the game starts with", () => {
    const play = startPlay(1, { ...PINNED_TIMING, maxStepsPerFrame: 10 });

    play.advance(100, NO_COMMANDS, () => undefined);

    expect(play.field.now).toBe(10);
  });
});

describe("FuzzDumpPlay.gameShown()", () => {
  it("shows the clump settling once it lies on the pile", () => {
    const play = playOf(gameOn([], ON_FLOOR), PINNED_TIMING);

    play.advance(16, NO_COMMANDS, () => undefined);

    expect(play.gameShown().settling).toBe(true);
  });

  it("shows no settle while the clump has room to fall", () => {
    const play = playOf(gameOn([], entryOf("tee")), PINNED_TIMING);

    play.advance(16, NO_COMMANDS, () => undefined);

    expect(play.gameShown().settling).toBe(false);
  });

  it("shows no settle while Relaxed holds the clump on the pile", () => {
    const play = playOf(gameOn([], ON_FLOOR), PINNED_TIMING);

    play.advance(
      16,
      { commands: [{ type: "relax", on: true }] },
      () => undefined,
    );

    expect(play.gameShown().settling).toBe(false);
  });

  it("shows no settle while the pile is busy under a clump on it", () => {
    const play = playOf(gameOn([], ON_FLOOR), PINNED_TIMING);
    play.field.busyUntil = stepOf(500);

    play.advance(16, NO_COMMANDS, () => undefined);

    expect(play.gameShown().settling).toBe(false);
  });

  it("shows no settle once the game is over, though its last clump lies on the pile", () => {
    const game = gameOn([], ON_FLOOR);
    game.over = true;

    const play = playOf(game, PINNED_TIMING);

    expect(play.gameShown().settling).toBe(false);
  });
});

describe("FuzzDumpPlay.changedWithoutEvent()", () => {
  it("tells a game shown before Relaxed held the clump on the pile from the game now", () => {
    const play = playOf(gameOn([], ON_FLOOR), PINNED_TIMING);
    const shown = play.gameShown();

    play.advance(
      16,
      { commands: [{ type: "relax", on: true }] },
      () => undefined,
    );

    expect(play.changedWithoutEvent(shown)).toBe(true);
  });

  it("tells a game shown before the pile's busy time ended under a clump on it from the game now", () => {
    const play = playOf(gameOn([], ON_FLOOR), PINNED_TIMING);
    play.field.busyUntil = stepOf(10);
    const shown = play.gameShown();

    play.advance(16, NO_COMMANDS, () => undefined);

    expect(play.changedWithoutEvent(shown)).toBe(true);
  });

  it("tells a game shown before Relaxed made it a relaxed one, the clump in the air, from the game now", () => {
    const play = playOf(gameOn([], entryOf("tee")), PINNED_TIMING);
    const shown = play.gameShown();

    play.advance(
      16,
      { commands: [{ type: "relax", on: true }] },
      () => undefined,
    );

    expect(play.changedWithoutEvent(shown)).toBe(true);
  });

  it("finds no change while the clump shown settling settles on", () => {
    const play = playOf(gameOn([], ON_FLOOR), PINNED_TIMING);
    const shown = play.gameShown();

    play.advance(16, NO_COMMANDS, () => undefined);

    expect(play.changedWithoutEvent(shown)).toBe(false);
  });
});
