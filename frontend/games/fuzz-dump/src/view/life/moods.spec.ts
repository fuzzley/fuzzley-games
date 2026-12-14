import { indexOf } from "@fz/core/grid";
import { newGame } from "../../rules/game/game";
import { shownGame } from "../../rules/game/shown";
import { stepOf } from "../../rules/play/steps";
import { COLUMNS } from "../../rules/tray/tray";
import { gameOn } from "../../testing/game_on";
import { clumpFuzzballId } from "../board/frame";
import { PINNED_FEEL } from "../timeline/feel";
import { playMsOf } from "../timeline/play_ms";
import type { LifeFeel } from "./life_feel";
import {
  type LifeMemory,
  type Mood,
  createMemory,
  moodsOf,
  remember,
} from "./moods";

/** A feel of the life's own for the specs, apart from the pinned one, whose numbers its own spec holds. */
const LIFE: LifeFeel = { glance: 0.5, glanceMs: 100 };

/** A stick of 3 lying in the sky over an empty tray, its box's top left a column in. */
const STICK_IN_THE_SKY = gameOn([], {
  shape: "stick-3",
  turn: 0,
  at: { x: 1, y: 0 },
});

/** Returns the moods of the clump in play's 3 fuzzballs, in its shape's order, a time into play. */
function clumpMoods(
  memory: LifeMemory,
  ms: number,
): readonly (Mood | undefined)[] {
  const moods = moodsOf(
    shownGame(STICK_IN_THE_SKY),
    memory,
    playMsOf(ms),
    PINNED_FEEL,
    LIFE,
  );
  return [0, 1, 2].map((place) => moods.get(clumpFuzzballId(place)));
}

/** Returns a memory that heard the clump move a column one way at a time of play. */
function movedAt(by: -1 | 1, ms: number): LifeMemory {
  const memory = createMemory();
  remember(memory, { type: "moved", by }, playMsOf(ms));
  return memory;
}

describe("moodsOf()", () => {
  it("gives each fuzzball in the tray a mood, by its id", () => {
    const game = newGame(1);
    game.clump = null;
    game.tray[indexOf({ x: 0, y: 15 }, COLUMNS)] = { kind: "red", id: 3 };
    game.tray[indexOf({ x: 1, y: 15 }, COLUMNS)] = { kind: "red", id: 10 };

    const moods = moodsOf(
      shownGame(game),
      createMemory(),
      playMsOf(0),
      PINNED_FEEL,
    );

    expect(new Set(moods.keys())).toEqual(new Set([3, 10]));
  });

  it("gives each fuzzball of the clump in play a mood, by its place in its shape", () => {
    const moods = moodsOf(
      shownGame(STICK_IN_THE_SKY),
      createMemory(),
      playMsOf(0),
      PINNED_FEEL,
    );

    expect(new Set(moods.keys())).toEqual(
      new Set([clumpFuzzballId(0), clumpFuzzballId(1), clumpFuzzballId(2)]),
    );
  });

  it("has the clump in play look straight down as it falls", () => {
    const moods = clumpMoods(createMemory(), 0);

    expect(moods.map((mood) => mood?.gaze)).toEqual([
      { x: 0, y: 1 },
      { x: 0, y: 1 },
      { x: 0, y: 1 },
    ]);
  });

  it("has the clump glance the way it moved, while the glance lasts", () => {
    const moods = clumpMoods(movedAt(-1, 1000), 1099);

    expect(moods.map((mood) => mood?.gaze)).toEqual([
      { x: -0.5, y: 1 },
      { x: -0.5, y: 1 },
      { x: -0.5, y: 1 },
    ]);
  });

  it("has the clump look straight down again once the glance is over", () => {
    const [mood] = clumpMoods(movedAt(1, 1000), 1100);

    expect(mood?.gaze).toEqual({ x: 0, y: 1 });
  });

  it("gives a new clump no glance of the last one's move", () => {
    const memory = movedAt(1, 1000);
    remember(memory, { type: "arrived", shape: "stick-3", fromPocket: false });

    const [mood] = clumpMoods(memory, 1050);

    expect(mood?.gaze).toEqual({ x: 0, y: 1 });
  });

  it("keeps no glance of a move heard at no time", () => {
    const memory = createMemory();
    remember(memory, { type: "moved", by: 1 });

    const [mood] = clumpMoods(memory, 0);

    expect(mood?.gaze).toEqual({ x: 0, y: 1 });
  });
});

describe("remember()", () => {
  it("remembers no shake till one comes, whatever else does", () => {
    const memory = createMemory();

    remember(memory, {
      type: "rested",
      record: {
        placed: [{ at: { x: 3, y: 15 }, cell: { kind: "red", id: 1 } }],
        dropped: 0,
        waves: [],
        levelBefore: 1,
        levelAfter: 1,
        over: false,
      },
      at: stepOf(1000),
      busyUntil: stepOf(1200),
    });

    expect(memory.shookAt).toBeNull();
  });
});
