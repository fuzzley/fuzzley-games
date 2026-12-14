import { at, replay, stepsOf } from "../../testing/replay";
import { newGame } from "../game/game";
import type { Command } from "./commands";
import type { LoggedEvent, PlayEvent } from "./events";
import type { FieldSteer } from "./field";
import { startPlay } from "./play";
import { stepOf } from "./steps";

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
    const play = startPlay(1);

    play.advance(40, NO_COMMANDS, () => undefined);
    play.advance(25, NO_COMMANDS, () => undefined);

    expect(play.field.now).toBe(65);
  });

  it("hands on each of the field's events once, oldest first, with the step it happened at", () => {
    const play = startPlay(1);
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
    const play = startPlay(1);
    const { heard, hear } = hearer();
    play.advance(16, NO_COMMANDS, () => undefined);

    play.advance(16, { commands: [{ type: "move", by: -1 }] }, hear);

    expect(heard).toEqual([{ at: 16, event: { type: "moved", by: -1 } }]);
  });

  it("keeps the commands of a frame too short for a step for the next frame's first step", () => {
    const play = startPlay(1);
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
    const play = startPlay(7);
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
