import { gameOn } from "../../testing/game_on";
import { at, replay } from "../../testing/replay";
import { gameOfScene } from "../../testing/scenes";
import type { Clump } from "../clumps/clump";
import type { ShapeId } from "../clumps/shapes";
import { entryOf } from "../game/arrival";
import type { RestRecord, ShakeRecord } from "../game/records";
import { drop } from "../game/rest";
import { SHAKE_COST } from "../game/scoring";
import { shake } from "../game/shake";
import type { PlayEvent } from "../play/events";
import { stepOf } from "../play/steps";
import { PINNED_TIMING } from "../timing";
import {
  describeEvent,
  describeEvents,
  describePause,
  describeResume,
  lineAfter,
  lineOf,
  shapeWords,
} from "./describe";

/** Returns the event of a rest that left a record. */
function restedWith(record: RestRecord | null): PlayEvent {
  if (record === null) {
    throw new Error("The scene's clump came to rest nowhere.");
  }
  return {
    type: "rested",
    record,
    at: stepOf(0),
    busyUntil: stepOf(90),
    timing: PINNED_TIMING,
  };
}

/** Returns the event of a shake that left a record. */
function shookWith(record: ShakeRecord | null): PlayEvent {
  if (record === null) {
    throw new Error("The scene's meter wasn't full.");
  }
  return {
    type: "shook",
    record,
    at: stepOf(0),
    busyUntil: stepOf(470),
    timing: PINNED_TIMING,
  };
}

describe("describeEvent()", () => {
  it.each<[ShapeId, string]>([
    ["stick-3", "Stick of 3"],
    ["elbow", "Elbow"],
    ["tee", "Tee"],
    ["hook-right", "Right hook"],
    ["zigzag-left", "Left zigzag"],
  ])("says a %s coming in as %j", (shape, words) => {
    expect(describeEvent({ type: "arrived", shape, fromPocket: false })).toBe(
      words,
    );
  });

  it("says a row a rest cleared, and its points", () => {
    const event = restedWith(drop(gameOfScene("a-row")));

    expect(describeEvent(event)).toBe("1 row, 100 points");
  });

  it("says the rows a rest cleared at once, and their points at the level", () => {
    const event = restedWith(drop(gameOfScene("four-rows")));

    expect(describeEvent(event)).toBe("4 rows, 2,000 points");
  });

  it("says a chain, with the rows and points of all its waves", () => {
    const event = restedWith(drop(gameOfScene("a-chain")));

    expect(describeEvent(event)).toBe("Chain, 2 rows, 300 points");
  });

  it("says nothing of a rest that cleared no row", () => {
    const event = restedWith(drop(gameOfScene("a-clump")));

    expect(describeEvent(event)).toBeNull();
  });

  it("says the rows a shake cleared, and their points", () => {
    const game = gameOn(["....1...", "1111.111"], entryOf("tee"));
    game.static = SHAKE_COST;

    expect(describeEvent(shookWith(shake(game)))).toBe("1 row, 50 points");
  });

  it("says nothing of a shake that cleared no row", () => {
    const game = gameOfScene("a-clump");
    game.static = SHAKE_COST;

    expect(describeEvent(shookWith(shake(game)))).toBeNull();
  });

  it.each<[PlayEvent, string]>([
    [{ type: "meterFull" }, "Shake ready"],
    [{ type: "level", level: 2, newShapes: true }, "Level 2, new shapes"],
    [{ type: "level", level: 4, newShapes: false }, "Level 4"],
    [
      { type: "over", at: stepOf(900), byRest: true, timing: PINNED_TIMING },
      "Game over",
    ],
  ])("says %j as %j", (event, words) => {
    expect(describeEvent(event)).toBe(words);
  });

  it.each<PlayEvent>([
    { type: "moved", by: 1 },
    { type: "turned", nudge: { x: 0, y: 0 } },
    { type: "refused" },
    { type: "stepped" },
    { type: "pocketed", swapped: true },
    { type: "nearRim", near: true },
  ])("says nothing of %j", (event) => {
    expect(describeEvent(event)).toBeNull();
  });
});

describe("describeEvents()", () => {
  it("says what a rest did, then the clump that came in, each a sentence", () => {
    const filling: Clump = { shape: "square", turn: 0, at: { x: 6, y: 0 } };
    const game = gameOn(["111111..", "111111.."], filling);
    game.rows = 8;
    game.static = SHAKE_COST - 1;
    const coming = shapeWords(game.next);

    const { events } = replay(game, [at(0, { type: "drop" })], 1);

    expect(describeEvents(events.map(({ event }) => event))).toBe(
      `2 rows, 300 points. Shake ready. Level 2, new shapes. ${coming}.`,
    );
  });

  it("says nothing of events that say nothing", () => {
    expect(
      describeEvents([{ type: "moved", by: 1 }, { type: "stepped" }]),
    ).toBeNull();
  });
});

describe("lineOf()", () => {
  it.each<[PlayEvent, string | null]>([
    [{ type: "meterFull" }, "Shake ready"],
    [{ type: "level", level: 3, newShapes: true }, "Level 3, new shapes"],
    [{ type: "level", level: 9, newShapes: false }, "Level 9"],
    [{ type: "arrived", shape: "tee", fromPocket: false }, null],
    [
      { type: "over", at: stepOf(900), byRest: true, timing: PINNED_TIMING },
      null,
    ],
  ])("shows %j as %j", (event, line) => {
    expect(lineOf(event)).toBe(line);
  });
});

describe("lineAfter()", () => {
  const rested = restedWith(drop(gameOfScene("a-clump")));
  const game = gameOfScene("a-clump");
  game.static = SHAKE_COST;
  const shook = shookWith(shake(game));

  it("shows only what came after the last rest", () => {
    expect(
      lineAfter(null, [
        { type: "level", level: 2, newShapes: true },
        rested,
        { type: "meterFull" },
      ]),
    ).toBe("Shake ready");
  });

  it("shows only what came after the last shake", () => {
    expect(
      lineAfter(null, [
        { type: "meterFull" },
        shook,
        { type: "level", level: 3, newShapes: false },
      ]),
    ).toBe("Level 3");
  });

  it("keeps the line where nothing came to rest or shook", () => {
    expect(
      lineAfter("Shake ready", [
        { type: "moved", by: 1 },
        { type: "stepped" },
        { type: "arrived", shape: "tee", fromPocket: false },
      ]),
    ).toBe("Shake ready");
  });

  it.each<[string, PlayEvent]>([
    ["a rest", rested],
    ["a shake", shook],
  ])("shows nothing after %s that shows nothing", (_, event) => {
    expect(lineAfter("Shake ready", [event])).toBeNull();
  });

  it.each<[string, PlayEvent]>([
    ["a rest", rested],
    ["a shake", shook],
  ])("shows nothing of what came before %s among the events", (_, event) => {
    expect(lineAfter(null, [{ type: "meterFull" }, event])).toBeNull();
  });
});

describe("describePause()", () => {
  it("says the score and the key that resumes", () => {
    expect(describePause(1200)).toBe(
      "Paused. Score 1,200. Press Enter to resume.",
    );
  });
});

describe("describeResume()", () => {
  it("says the game resumed", () => {
    expect(describeResume()).toBe("Resumed.");
  });
});
