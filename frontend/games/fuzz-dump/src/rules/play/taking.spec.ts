import { pictureOf } from "../../testing/board_picture";
import { gameOn } from "../../testing/game_on";
import { at, replay, stepsOf } from "../../testing/replay";
import type { Clump } from "../clumps/clump";
import { entryOf } from "../game/arrival";
import { PINNED_TIMING } from "../timing";
import type { PlayEvent } from "./events";

/** A tee as it comes in, in columns 3 to 5 of the sky. */
const TEE = entryOf("tee");

/** A stick of 3 standing in column 1, rows 10 to 12. */
const STANDING: Clump = { shape: "stick-3", turn: 1, at: { x: -1, y: 10 } };

/** A square in columns 7 and 8, its lowest row the sky's last, so a drop fills the floor's row of `ALL_BUT_TWO`. */
const FILLING: Clump = { shape: "square", turn: 0, at: { x: 6, y: 0 } };

/** A floor's row with its last 2 squares empty. */
const ALL_BUT_TWO = ["111111.."];

/** A pile standing in column 2, from the rim to the floor, beside `STANDING`. */
const SHAFT = Array.from({ length: 14 }, () => ".1......");

/** A pile hanging in the sky over the middle of the tray, where every clump comes in. */
const SKY_BLOCKED = [
  "..1111..",
  "..1111..",
  ...Array.from({ length: 14 }, () => "........"),
];

/** A square in columns 1 and 2, clear of `SKY_BLOCKED`. */
const BESIDE: Clump = { shape: "square", turn: 0, at: { x: 0, y: 8 } };

/** Returns the events a replay heard, without their steps. */
function eventsOf(events: readonly { event: PlayEvent }[]): PlayEvent[] {
  return events.map(({ event }) => event);
}

describe("takeCommand()", () => {
  describe("a move", () => {
    it("moves the clump a column, and logs nothing for a move into the wall", () => {
      const game = gameOn([], TEE);
      const left = { type: "move", by: -1 } as const;

      const { events, field } = replay(
        game,
        [at(0, left), at(10, left), at(20, left)],
        30,
      );

      expect({
        moved: stepsOf(events, "moved"),
        x: field.game.clump?.at.x,
      }).toEqual({ moved: [0, 10], x: 0 });
    });
  });

  describe("a turn", () => {
    it("turns the clump where it has room, logging no nudge", () => {
      const game = gameOn([], TEE);

      const { events, field } = replay(
        game,
        [at(0, { type: "turn", way: 1 })],
        1,
      );

      expect({
        events: eventsOf(events),
        turn: field.game.clump?.turn,
      }).toEqual({
        events: [{ type: "turned", nudge: { x: 0, y: 0 } }],
        turn: 1,
      });
    });

    it("logs the nudge a squeezed turn took", () => {
      const game = gameOn([], STANDING);

      const { events } = replay(game, [at(0, { type: "turn", way: 1 })], 1);

      expect(eventsOf(events)).toEqual([
        { type: "turned", nudge: { x: 1, y: 0 } },
      ]);
    });

    it("logs a turn with no room as refused, and leaves the clump be", () => {
      const game = gameOn(SHAFT, STANDING);

      const { events, field } = replay(
        game,
        [at(0, { type: "turn", way: -1 })],
        1,
      );

      expect({ events: eventsOf(events), clump: field.game.clump }).toEqual({
        events: [{ type: "refused" }],
        clump: STANDING,
      });
    });
  });

  describe("a drop", () => {
    it("drops the clump to rest, logs the rest with the pile busy 90 steps, then the next clump coming in", () => {
      const game = gameOn([], TEE);
      const { next } = game;

      const { events, field } = replay(game, [at(5, { type: "drop" })], 6);

      expect({
        events,
        tray: pictureOf(field.game.tray, 2),
        busyUntil: field.busyUntil,
      }).toEqual({
        events: [
          {
            at: 5,
            event: {
              type: "rested",
              record: expect.objectContaining({
                dropped: 14,
                waves: [],
              }) as unknown,
              at: 5,
              busyUntil: 95,
              timing: PINNED_TIMING,
            },
          },
          { at: 5, event: { type: "arrived", shape: next, fromPocket: false } },
        ],
        tray: ["...3....", "..333..."],
        busyUntil: 95,
      });
    });

    it("keeps the pile busy until the beats of the row it cleared ready the next clump", () => {
      const game = gameOn(ALL_BUT_TWO, FILLING);

      const { events } = replay(game, [at(10, { type: "drop" })], 11);

      // A row's static and hop end 480 ms in, the 2 fuzzballs over it
      // fall a row in 125 ms, and 90 ms between waves and 90 ms of entry
      // follow.
      expect(eventsOf(events)[0]).toEqual({
        type: "rested",
        record: expect.objectContaining({ dropped: 14 }) as unknown,
        at: 10,
        busyUntil: 795,
        timing: PINNED_TIMING,
      });
    });

    it("logs no arrival where the next clump has no room to come in, which ends the game", () => {
      const game = gameOn(SKY_BLOCKED, BESIDE);

      const { events, field } = replay(game, [at(0, { type: "drop" })], 1);

      expect({ events: eventsOf(events), over: field.game.over }).toEqual({
        events: [
          {
            type: "rested",
            record: expect.objectContaining({ over: true }) as unknown,
            at: 0,
            busyUntil: 90,
            timing: PINNED_TIMING,
          },
        ],
        over: true,
      });
    });
  });

  describe("the pocket", () => {
    it("tucks the clump away and brings in the next, then refuses until a clump comes to rest", () => {
      const game = gameOn([], TEE);
      const { next } = game;

      const { events, field } = replay(
        game,
        [at(0, { type: "pocket" }), at(1, { type: "pocket" })],
        2,
      );

      expect({ events, pocket: field.game.pocket }).toEqual({
        events: [
          { at: 0, event: { type: "pocketed", swapped: false } },
          { at: 0, event: { type: "arrived", shape: next, fromPocket: false } },
          { at: 1, event: { type: "refused" } },
        ],
        pocket: "tee",
      });
    });

    it("swaps the clump with the one tucked away once a clump has come to rest", () => {
      const game = gameOn([], TEE);
      game.pocket = "square";

      const { events } = replay(game, [at(0, { type: "pocket" })], 1);

      expect(eventsOf(events)).toEqual([
        { type: "pocketed", swapped: true },
        { type: "arrived", shape: "square", fromPocket: true },
      ]);
    });

    it("ends the game where the clump it brings has no room to come in, logging no arrival", () => {
      const game = gameOn(SKY_BLOCKED, BESIDE);

      const { events, field } = replay(game, [at(0, { type: "pocket" })], 1);

      expect({ events: eventsOf(events), over: field.game.over }).toEqual({
        events: [
          { type: "pocketed", swapped: false },
          { type: "over", at: 1, byRest: false, timing: PINNED_TIMING },
        ],
        over: true,
      });
    });
  });

  describe("a shake", () => {
    it("shakes the pile once the meter is full, keeping it busy until the shake's beats ready the next clump", () => {
      const game = gameOn([], TEE);
      game.static = 12;

      const { events, field } = replay(game, [at(3, { type: "shake" })], 4);

      expect({ events, static: field.game.static }).toEqual({
        events: [
          {
            at: 3,
            event: {
              type: "shook",
              record: expect.objectContaining({
                rows: [],
                score: 0,
              }) as unknown,
              at: 3,
              busyUntil: 473,
              timing: PINNED_TIMING,
            },
          },
        ],
        static: 0,
      });
    });

    it("does nothing while the meter isn't full", () => {
      const game = gameOn([], TEE);
      game.static = 11;

      const { events, field } = replay(game, [at(0, { type: "shake" })], 1);

      expect({ events, static: field.game.static }).toEqual({
        events: [],
        static: 11,
      });
    });
  });

  describe("a tap on a column", () => {
    it("moves the clump until the tapped column lies under its middle", () => {
      const game = gameOn([], TEE);

      const { events, field } = replay(
        game,
        [at(0, { type: "moveTo", column: 7 })],
        1,
      );

      expect({
        moved: stepsOf(events, "moved"),
        x: field.game.clump?.at.x,
      }).toEqual({ moved: [0, 0, 0], x: 5 });
    });

    it("moves a clump an even number of columns wide until the tapped column lies under the left of its middle two", () => {
      const game = gameOn([], entryOf("square"));

      const { field } = replay(game, [at(0, { type: "moveTo", column: 1 })], 1);

      expect(field.game.clump?.at.x).toBe(1);
    });

    it("moves the clump no further than a wall lets its whole width", () => {
      const game = gameOn([], TEE);

      const { field } = replay(game, [at(0, { type: "moveTo", column: 0 })], 1);

      expect(field.game.clump?.at.x).toBe(0);
    });

    it("moves the clump as far as it has room toward the column", () => {
      const game = gameOn(
        Array.from({ length: 14 }, () => "......1."),
        { ...TEE, at: { x: 2, y: 9 } },
      );

      const { events, field } = replay(
        game,
        [at(0, { type: "moveTo", column: 7 })],
        1,
      );

      expect({
        moved: stepsOf(events, "moved"),
        x: field.game.clump?.at.x,
      }).toEqual({ moved: [0], x: 3 });
    });

    it.each([2, 3, 4])(
      "drops the clump where the tapped column, %i, is one of its own",
      (column) => {
        const game = gameOn([], TEE);

        const { events } = replay(game, [at(0, { type: "moveTo", column })], 1);

        expect(stepsOf(events, "rested")).toEqual([0]);
      },
    );
  });

  it("takes a frame's commands in the order they came", () => {
    const game = gameOn([], TEE);

    const { field } = replay(
      game,
      [at(0, { type: "turn", way: 1 }), at(0, { type: "moveTo", column: 0 })],
      1,
    );

    expect(field.game.clump).toEqual({
      shape: "tee",
      turn: 1,
      at: { x: -1, y: 0 },
    });
  });

  it("does nothing with no clump in play", () => {
    const game = gameOn([], null);

    const { events, field } = replay(
      game,
      [
        at(0, { type: "drop" }),
        at(0, { type: "moveTo", column: 0 }),
        at(0, { type: "turn", way: 1 }),
        at(0, { type: "pocket" }),
      ],
      1,
    );

    expect({ events, nextId: field.game.nextId }).toEqual({
      events: [],
      nextId: 1,
    });
  });

  it("does nothing but log its end once the game is over", () => {
    const game = gameOn([], TEE);
    game.over = true;

    const { events, field } = replay(
      game,
      [
        at(0, { type: "move", by: 1 }),
        at(0, { type: "hold", way: "left" }),
        at(0, { type: "pocket" }),
      ],
      300,
    );

    expect({
      events,
      clump: field.game.clump,
      pocket: field.game.pocket,
    }).toEqual({
      events: [
        {
          at: 1,
          event: { type: "over", at: 1, byRest: false, timing: PINNED_TIMING },
        },
      ],
      clump: TEE,
      pocket: null,
    });
  });
});
