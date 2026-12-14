import { indexOf } from "@fz/core/grid";
import { itemAt } from "@fz/core/records";
import { beatsOf } from "../../rules/beats/beats";
import { type Game, newGame } from "../../rules/game/game";
import type { RestRecord } from "../../rules/game/records";
import { squaresOf } from "../../rules/clumps/clump";
import { shownGame } from "../../rules/game/shown";
import { stepOf } from "../../rules/play/steps";
import { PINNED_TIMING, type Timing } from "../../rules/timing";
import { COLUMNS, type Placed } from "../../rules/tray/tray";
import { gameOn } from "../../testing/game_on";
import { clumpFuzzballId } from "../board/clump_ids";
import { nodsOffAfterMs } from "../timeline/end";
import type { Feel } from "../timeline/feel";
import { playMsOf } from "../timeline/play_ms";
import {
  AT_PEACE,
  type LifeMemory,
  type Mood,
  MoodBook,
  type Moods,
  createMemory,
  moodsOf,
  remember,
} from "./moods";
import { type LifeFeel, lifeFor } from "./life_feel";
import {
  BLINKING,
  SELDOM_BLINKING,
  SPEC_LIFE,
  UNBLINKING,
  blinkMsOf,
} from "./testing/spec_life";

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
    UNBLINKING,
    SPEC_LIFE,
  );
  return [0, 1, 2].map((place) => moods.get(clumpFuzzballId(place)));
}

/** Returns a memory that heard the clump move a column one way at a time of play. */
function movedAt(by: -1 | 1, ms: number): LifeMemory {
  const memory = createMemory();
  remember(memory, { type: "moved", by }, playMsOf(ms));
  return memory;
}

/**
 * Returns a game of a stick of 3 lying in the sky over the tray's 3 left
 * columns, on a floor drawn as a row of digits: the stick rests on those of
 * them under it, the fuzzballs' ids counting up from 1 from the left.
 */
function stickOver(floor: string): Game {
  return gameOn([floor], { shape: "stick-3", turn: 0, at: { x: 0, y: 0 } });
}

/** The stick over a floor it would rest on at either end, leaving a gap under its middle, beside a fuzzball (3) apart. */
const OVER_A_GAP = stickOver("2.2..1..");

/** The stick over a floor it would rest on all along, with no gap under it, beside a fuzzball (4) apart. */
const OVER_A_RUN = stickOver("222..1..");

/** A column of 12 fuzzballs up the left wall, its top in the last row within 3 of the rim, so the pile is near it; their ids from 1 at the top. */
const NEAR_THE_RIM: readonly string[] = Array.from(
  { length: 12 },
  () => "1.......",
);

/** A floor 1 short of full, its gap in the 5th column, the fuzzballs' ids from 1 at the left. */
const ONE_SHORT = "1111.111";

/** Returns each fuzzball's mood in a game, a time into play, as the life remembers it, by default with motion and no blinks. */
function moodsAt(
  game: Game,
  ms: number,
  memory = createMemory(),
  motion = true,
  feel: Feel = UNBLINKING,
): Moods {
  return moodsOf(
    shownGame(game),
    memory,
    playMsOf(ms),
    feel,
    lifeFor(SPEC_LIFE, motion),
  );
}

/** Returns a memory that heard a fuzzball (99) come to rest at a time of play, the pile busy till another. */
function restedAt(ms: number, busyUntilMs: number): LifeMemory {
  const memory = createMemory();
  remember(
    memory,
    {
      type: "rested",
      record: {
        placed: [{ at: { x: 7, y: 15 }, cell: { kind: "red", id: 99 } }],
        dropped: 0,
        waves: [],
        levelBefore: 1,
        levelAfter: 1,
        over: false,
      },
      at: stepOf(ms),
      busyUntil: stepOf(busyUntilMs),
      timing: PINNED_TIMING,
    },
    playMsOf(ms),
  );
  return memory;
}

/** Returns a memory that heard the pile shake at a time of play, the pile busy till another. */
function shakenAt(ms: number, busyUntilMs: number): LifeMemory {
  const memory = createMemory();
  remember(
    memory,
    {
      type: "shook",
      record: {
        falls: [],
        rows: [],
        cleared: [],
        settle: [],
        score: 0,
        holesBefore: 0,
      },
      at: stepOf(ms),
      busyUntil: stepOf(busyUntilMs),
      timing: PINNED_TIMING,
    },
    playMsOf(ms),
  );
  return memory;
}

/** A column of 4 up the left wall, beside a fuzzball (5) on the floor: the floor's fuzzball (4) is under 3, their ids from 1 at the top. */
const UNDER_3: readonly string[] = [
  "1.......",
  "1.......",
  "1.......",
  "11......",
];

/** Two columns of 4, apart: the floor's fuzzballs (7 and 8) are each under 3, their ids from 1 at the top. */
const TWO_COLUMNS: readonly string[] = [
  "1...1...",
  "1...1...",
  "1...1...",
  "1...1...",
];

/** A wave's falls of the floor's fuzzballs of `TWO_COLUMNS`, each falling its own distance, so each lands at a beat of its own. */
const TWO_FALLS = [
  { ids: [7], by: 1 },
  { ids: [8], by: 3 },
];

/** Returns a fuzzball with an id where a clump came to rest, its square no matter to the life. */
function placedOf(id: number): Placed {
  return { at: { x: 0, y: 0 }, cell: { kind: "red", id } };
}

/** Returns a record of a clump's rest that placed fuzzballs, by their ids, and set off a wave that cleared some and let others fall, each fall by its ids and how far, or none. */
function restOf(
  placed: readonly number[],
  wave: {
    readonly cleared: readonly number[];
    readonly falls: readonly {
      readonly ids: readonly number[];
      readonly by: number;
    }[];
  } | null = null,
): RestRecord {
  return {
    placed: placed.map(placedOf),
    dropped: 0,
    waves:
      wave === null
        ? []
        : [
            {
              rows: [15],
              cleared: wave.cleared.map(placedOf),
              falls: wave.falls.map(({ ids, by }) => ({
                cells: ids.map(placedOf),
                by,
              })),
              score: 100,
              static: 1,
            },
          ],
    levelBefore: 1,
    levelAfter: 1,
    over: false,
  };
}

/**
 * Keeps a rest in a memory, heard at a time of play, the pile busy till
 * another or no longer, reckoned with a timing, the pinned one unless
 * given, and returns the memory.
 */
function heardRest(
  memory: LifeMemory,
  record: RestRecord,
  ms: number,
  busyUntilMs = ms,
  timing: Timing = PINNED_TIMING,
): LifeMemory {
  remember(
    memory,
    {
      type: "rested",
      record,
      at: stepOf(ms),
      busyUntil: stepOf(busyUntilMs),
      timing,
    },
    playMsOf(ms),
  );
  return memory;
}

/** Returns a memory that heard the column of 4 and the fuzzball beside it come to rest as play began. */
function restedAtStart(): LifeMemory {
  return heardRest(createMemory(), restOf([1, 2, 3, 4, 5]), 0);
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
      UNBLINKING,
      SPEC_LIFE,
    );

    expect(new Set(moods.keys())).toEqual(new Set([3, 10]));
  });

  it("gives each fuzzball of the clump in play a mood, by its place in its shape", () => {
    const moods = moodsOf(
      shownGame(STICK_IN_THE_SKY),
      createMemory(),
      playMsOf(0),
      UNBLINKING,
      SPEC_LIFE,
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
    remember(
      memory,
      { type: "arrived", shape: "stick-3", fromPocket: false },
      playMsOf(1000),
    );

    const [mood] = clumpMoods(memory, 1050);

    expect(mood?.gaze).toEqual({ x: 0, y: 1 });
  });
});

describe("moodsOf()'s landing tell", () => {
  it("has the fuzzballs the clump will land on look up and stand taller", () => {
    const moods = moodsAt(OVER_A_GAP, 0);

    expect([1, 2].map((id) => moods.get(id))).toEqual([
      expect.objectContaining({ gaze: { x: 0, y: -1 }, stretch: 0.2 }),
      expect.objectContaining({ gaze: { x: 0, y: -1 }, stretch: 0.2 }),
    ]);
  });

  it("leaves a fuzzball the clump won't land on at peace", () => {
    const moods = moodsAt(OVER_A_GAP, 0);

    expect(moods.get(3)).toEqual(AT_PEACE);
  });

  it("has them smile where the clump will fit with no gap under it", () => {
    const moods = moodsAt(OVER_A_RUN, 0);

    expect([1, 2, 3].map((id) => moods.get(id)?.face)).toEqual([
      "happy",
      "happy",
      "happy",
    ]);
  });

  it("has them keep the rest face where the clump would leave a gap", () => {
    const moods = moodsAt(OVER_A_GAP, 0);

    expect([1, 2].map((id) => moods.get(id)?.face)).toEqual(["rest", "rest"]);
  });

  it.each([
    { ms: 0, rise: 0.05 },
    { ms: (100 * Math.PI) / 2, rise: 0.1 },
    { ms: (100 * 3 * Math.PI) / 2, rise: 0 },
  ])("bobs them up $rise squares $ms ms into play", ({ ms, rise }) => {
    const moods = moodsAt(OVER_A_GAP, ms);

    expect(moods.get(1)?.rise).toBeCloseTo(rise, 9);
  });

  it("has them look up and smile, but neither stretch nor bob, with Less motion", () => {
    const moods = moodsAt(OVER_A_RUN, 300, createMemory(), false);

    expect(moods.get(1)).toEqual({
      ...AT_PEACE,
      face: "happy",
      gaze: { x: 0, y: -1 },
    });
  });

  it("tells nothing while the pile is busy after a rest", () => {
    const moods = moodsAt(OVER_A_GAP, 1499, restedAt(1000, 1500));

    expect(moods.get(1)).toEqual(AT_PEACE);
  });

  it("tells nothing while the pile is busy after a shake", () => {
    const moods = moodsAt(OVER_A_GAP, 1899, shakenAt(1000, 1900));

    expect(moods.get(1)).toEqual(AT_PEACE);
  });

  it("tells again once the pile is at rest", () => {
    const moods = moodsAt(OVER_A_GAP, 1500, restedAt(1000, 1500));

    expect(moods.get(1)?.gaze).toEqual({ x: 0, y: -1 });
  });
});

describe("moodsOf()'s pile at rest", () => {
  it("has the top rows of a pile near the rim worry, looking up", () => {
    const moods = moodsAt(gameOn(NEAR_THE_RIM, null), 0);

    expect([1, 2, 3].map((id) => moods.get(id))).toEqual([
      { ...AT_PEACE, face: "worry", gaze: { x: 0, y: -0.5 } },
      { ...AT_PEACE, face: "worry", gaze: { x: 0, y: -0.5 } },
      { ...AT_PEACE, face: "worry", gaze: { x: 0, y: -0.5 } },
    ]);
  });

  it("leaves the rows under the worried ones at peace", () => {
    const moods = moodsAt(gameOn(NEAR_THE_RIM, null), 0);

    expect(moods.get(4)).toEqual(AT_PEACE);
  });

  it("has a worried fuzzball worry rather than look at its row's gap", () => {
    const game = gameOn([ONE_SHORT, ...NEAR_THE_RIM.slice(1)], null);

    const moods = moodsAt(game, 0);

    expect(moods.get(1)).toEqual({
      ...AT_PEACE,
      face: "worry",
      gaze: { x: 0, y: -0.5 },
    });
  });

  it("has a row 1 short look at its gap, from either side", () => {
    const moods = moodsAt(gameOn([ONE_SHORT], null), 0);

    expect([1, 4, 5, 7].map((id) => moods.get(id)?.gaze)).toEqual([
      { x: 1, y: 0 },
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: -1, y: 0 },
    ]);
  });

  it("has the landing tell come before worry", () => {
    const game = gameOn(NEAR_THE_RIM, {
      shape: "stick-3",
      turn: 0,
      at: { x: 0, y: 0 },
    });

    const moods = moodsAt(game, 0);

    expect(moods.get(1)).toEqual(
      expect.objectContaining({ face: "rest", gaze: { x: 0, y: -1 } }),
    );
  });

  it("has the landing tell come before the gap's look", () => {
    const moods = moodsAt(stickOver(ONE_SHORT), 0);

    expect(moods.get(1)).toEqual(
      expect.objectContaining({ face: "happy", gaze: { x: 0, y: -1 } }),
    );
  });
});

describe("moodsOf()'s dozing", () => {
  it("has a fuzzball under as many others as the feel says doze once it has been awake as long as it lets", () => {
    const moods = moodsAt(gameOn(UNDER_3, null), 10001, restedAtStart());

    expect(moods.get(4)).toEqual({ ...AT_PEACE, face: "sleepy" });
  });

  it("keeps it awake till then", () => {
    const moods = moodsAt(gameOn(UNDER_3, null), 10000, restedAtStart());

    expect(moods.get(4)).toEqual(AT_PEACE);
  });

  it("keeps a fuzzball under fewer others awake", () => {
    const moods = moodsAt(gameOn(UNDER_3, null), 10001, restedAtStart());

    expect(moods.get(3)).toEqual(AT_PEACE);
  });

  it("wakes a fuzzball beside a clump as it comes to rest", () => {
    const memory = heardRest(restedAtStart(), restOf([5]), 5000);

    const moods = moodsAt(gameOn(UNDER_3, null), 10001, memory);

    expect(moods.get(4)).toEqual(AT_PEACE);
  });

  it("keeps a fuzzball dozing as a clump comes to rest away from it", () => {
    const game = gameOn([...UNDER_3.slice(0, 3), "11.....1"], null);
    const memory = heardRest(createMemory(), restOf([1, 2, 3, 4, 5, 6]), 0);
    heardRest(memory, restOf([6]), 5000);

    const moods = moodsAt(game, 10001, memory);

    expect(moods.get(4)?.face).toBe("sleepy");
  });

  it.each([
    { id: 7, fall: 0, after: 10000, mood: AT_PEACE },
    { id: 7, fall: 0, after: 10001, mood: { ...AT_PEACE, face: "sleepy" } },
    { id: 8, fall: 1, after: 10000, mood: AT_PEACE },
    { id: 8, fall: 1, after: 10001, mood: { ...AT_PEACE, face: "sleepy" } },
  ])(
    "wakes a fuzzball that falls in a chain as its own fall lands, by the rules' beats: $id, $after ms on",
    ({ id, fall, after, mood }) => {
      const record = restOf([], { cleared: [], falls: TWO_FALLS });
      const memory = heardRest(
        createMemory(),
        restOf([1, 2, 3, 4, 5, 6, 7, 8]),
        0,
      );
      heardRest(memory, record, 5000);
      const { falls } = itemAt(beatsOf(record, PINNED_TIMING).waves, 0);
      const landed = 5000 + itemAt(falls, fall).landMs;

      const moods = moodsAt(gameOn(TWO_COLUMNS, null), landed + after, memory);

      expect(moods.get(id)).toEqual(mood);
    },
  );

  it("wakes every fuzzball as a shake settles, a while after it", () => {
    const memory = restedAtStart();
    remember(
      memory,
      {
        type: "shook",
        record: {
          falls: [],
          rows: [],
          cleared: [],
          settle: [],
          score: 0,
          holesBefore: 0,
        },
        at: stepOf(5000),
        busyUntil: stepOf(5000),
        timing: PINNED_TIMING,
      },
      playMsOf(5000),
    );

    const moods = moodsAt(gameOn(UNDER_3, null), 17000, memory);

    expect(moods.get(4)).toEqual(AT_PEACE);
  });

  it("has a row 1 short look at its gap rather than doze", () => {
    const game = gameOn([...UNDER_3.slice(0, 3), "1111.111"], null);

    const moods = moodsAt(game, 10001, restedAtStart());

    expect(moods.get(4)?.gaze).toEqual({ x: 1, y: 0 });
  });

  it("has every fuzzball it knows nothing of doze once play has gone on as long as the feel lets one stay awake", () => {
    const moods = moodsAt(gameOn(NEAR_THE_RIM, null), 10001);

    expect(
      [4, 5, 6, 7, 8, 9, 10, 11, 12].map((id) => moods.get(id)?.face),
    ).toEqual(Array.from({ length: 9 }, () => "sleepy"));
  });

  it("has those it knows nothing of doze one by one, not all at once", () => {
    const moods = moodsAt(gameOn(NEAR_THE_RIM, null), 5000);

    const faces = new Set(
      [4, 5, 6, 7, 8, 9, 10, 11, 12].map((id) => moods.get(id)?.face),
    );

    expect(faces).toEqual(new Set(["rest", "sleepy"]));
  });
});

describe("moodsOf()'s game over", () => {
  /** A timing whose pile nods off half as fast as the pinned one's. */
  const SLOWER: Timing = {
    ...PINNED_TIMING,
    nodOffSquareMs: 2 * PINNED_TIMING.nodOffSquareMs,
  };

  /** Returns a memory that heard the stick's last rest at 1,000 ms, reckoned with a timing, the pinned one unless given, the pile busy till 1,500 ms. */
  function lastRestHeard(timing: Timing = PINNED_TIMING): LifeMemory {
    return heardRest(createMemory(), restOf([]), 1000, 1500, timing);
  }

  /** Returns the moods of the stick over a gap, the game over, as a memory heard it, by default that of its last rest by the pinned timing, under blinks of 100 ms that come only as the pile nods off. */
  function overAt(ms: number, memory: LifeMemory = lastRestHeard()): Moods {
    const game = stickOver("2.2..1..");
    game.over = true;
    return moodsAt(game, ms, memory, true, SELDOM_BLINKING);
  }

  /** The first whole millisecond of play at which the stick's first fuzzball has started to nod off, by the pinned timing, the pile at rest at 1,500 ms unless given another time. */
  function firstNodsOffAt(restMs = 1500): number {
    const [first] = squaresOf(OVER_A_GAP.clump!);
    return Math.ceil(restMs + nodsOffAfterMs(first!, PINNED_TIMING));
  }

  /** Returns a memory that heard the stick's last rest at 1,000 ms, the pile busy till 1,500, then the game's end at a time of play, by a rest or not, each reckoned with a timing. */
  function heardEnd(
    restTiming: Timing,
    end: {
      readonly ms: number;
      readonly byRest: boolean;
      readonly timing: Timing;
    },
  ): LifeMemory {
    const memory = lastRestHeard(restTiming);
    remember(
      memory,
      {
        type: "over",
        at: stepOf(end.ms),
        byRest: end.byRest,
        timing: end.timing,
      },
      playMsOf(end.ms),
    );
    return memory;
  }

  /** The mood of the stick's first fuzzball. */
  function firstOfStick(moods: Moods): Mood | undefined {
    return moods.get(clumpFuzzballId(0));
  }

  it("has every fuzzball in the tray doze once the game's last moment is done", () => {
    const moods = overAt(1500);

    expect([1, 2, 3].map((id) => moods.get(id))).toEqual(
      Array.from({ length: 3 }, () => ({ ...AT_PEACE, face: "sleepy" })),
    );
  });

  it("keeps the clump the game ended on looking down till its square's turn to nod off", () => {
    const moods = overAt(firstNodsOffAt() - 1);

    expect(firstOfStick(moods)).toEqual({ ...AT_PEACE, gaze: { x: 0, y: 1 } });
  });

  it("has it blink as its square's turn comes", () => {
    const moods = overAt(firstNodsOffAt() + 1);

    expect(firstOfStick(moods)).toEqual({ ...AT_PEACE, face: "blink" });
  });

  it("has it doze a blink after", () => {
    const moods = overAt(firstNodsOffAt() + SELDOM_BLINKING.blink.blinkMs + 1);

    expect(firstOfStick(moods)).toEqual({ ...AT_PEACE, face: "sleepy" });
  });

  it("nods it off by the timing the game's last rest was reckoned with", () => {
    const moods = overAt(firstNodsOffAt() + 1, lastRestHeard(SLOWER));

    expect(firstOfStick(moods)).toEqual({ ...AT_PEACE, gaze: { x: 0, y: 1 } });
  });

  it("keeps nodding it off by the last rest's timing where that rest ended the game, though the end came by another", () => {
    const memory = heardEnd(SLOWER, {
      ms: 1500,
      byRest: true,
      timing: PINNED_TIMING,
    });

    const moods = overAt(firstNodsOffAt() + 1, memory);

    expect(firstOfStick(moods)).toEqual({ ...AT_PEACE, gaze: { x: 0, y: 1 } });
  });

  it("nods it off by the end's own timing where the pocket ended the game, not the last rest's", () => {
    const memory = heardEnd(PINNED_TIMING, {
      ms: 1010,
      byRest: false,
      timing: SLOWER,
    });

    const moods = overAt(firstNodsOffAt(1010) + 1, memory);

    expect(firstOfStick(moods)).toEqual({ ...AT_PEACE, gaze: { x: 0, y: 1 } });
  });

  it("has it doze at once in a game over before the life heard its end, as one taken up over", () => {
    const moods = overAt(0, createMemory());

    expect(firstOfStick(moods)).toEqual({ ...AT_PEACE, face: "sleepy" });
  });

  it("leaves the fuzzballs as they were while the game's last moment plays", () => {
    const moods = overAt(1499);

    expect(moods.get(3)).toEqual(AT_PEACE);
  });

  it("has every fuzzball in the tray doze from a game's end that cut its last rest short, as one the pocket ended", () => {
    const memory = heardEnd(PINNED_TIMING, {
      ms: 1010,
      byRest: false,
      timing: PINNED_TIMING,
    });

    const moods = overAt(1010, memory);

    expect(moods.get(3)).toEqual({ ...AT_PEACE, face: "sleepy" });
  });
});

describe("moodsOf()'s blinks", () => {
  /** Returns the moods at a time of play under a feel's blinks. */
  function blinkingAt(
    game: Game,
    ms: number,
    feel: Feel,
    memory = createMemory(),
  ): Moods {
    return moodsAt(game, ms, memory, true, feel);
  }

  it("shuts a fuzzball's eyes as its id and the time have it blink", () => {
    const moods = blinkingAt(OVER_A_GAP, blinkMsOf(3, BLINKING), BLINKING);

    expect(moods.get(3)).toEqual({ ...AT_PEACE, face: "blink" });
  });

  it("keeps its eyes open between blinks", () => {
    const ms = blinkMsOf(3, BLINKING) - 1;

    const moods = blinkingAt(OVER_A_GAP, ms, BLINKING);

    expect(moods.get(3)).toEqual(AT_PEACE);
  });

  it("keeps where it looks as it blinks", () => {
    const game = gameOn([ONE_SHORT], null);

    const moods = blinkingAt(game, blinkMsOf(1, BLINKING), BLINKING);

    expect(moods.get(1)).toEqual({
      ...AT_PEACE,
      face: "blink",
      gaze: { x: 1, y: 0 },
    });
  });

  it("blinks a fuzzball a while after its clump comes to rest", () => {
    const memory = heardRest(createMemory(), restOf([3]), 1000);

    const moods = blinkingAt(OVER_A_GAP, 1030, SELDOM_BLINKING, memory);

    expect(moods.get(3)?.face).toBe("blink");
  });

  it.each([1029, 1130])(
    "keeps its eyes open %i ms into play, before or after that blink",
    (ms) => {
      const memory = heardRest(createMemory(), restOf([3]), 1000);

      const moods = blinkingAt(OVER_A_GAP, ms, SELDOM_BLINKING, memory);

      expect(moods.get(3)?.face).toBe("rest");
    },
  );

  it("blinks a fuzzball a while after it falls in a chain, as its fall lands", () => {
    const record = restOf([], { cleared: [], falls: [{ ids: [3], by: 2 }] });
    const memory = heardRest(createMemory(), record, 1000);
    const { falls } = itemAt(beatsOf(record, PINNED_TIMING).waves, 0);
    const landed = 1000 + itemAt(falls, 0).landMs;

    const moods = blinkingAt(OVER_A_GAP, landed + 30, SELDOM_BLINKING, memory);

    expect(moods.get(3)?.face).toBe("blink");
  });

  it("lets no dozing fuzzball blink", () => {
    const ms = blinkMsOf(4, BLINKING, 10001);

    const moods = blinkingAt(
      gameOn(UNDER_3, null),
      ms,
      BLINKING,
      restedAtStart(),
    );

    expect(moods.get(4)?.face).toBe("sleepy");
  });

  it("lets no fuzzball of the falling clump blink", () => {
    const ms = blinkMsOf(clumpFuzzballId(0), BLINKING);

    const moods = blinkingAt(STICK_IN_THE_SKY, ms, BLINKING);

    expect(moods.get(clumpFuzzballId(0))?.face).toBe("rest");
  });
});

describe("MoodBook", () => {
  /** Writes the moods of a game a time into play into a book, as `moodsAt()` works them out, in a life, the spec's with motion unless given, and returns whether any changed. */
  function writeAt(
    book: MoodBook,
    game: Game,
    ms: number,
    life: LifeFeel = lifeFor(SPEC_LIFE, true),
  ): boolean {
    return book.write(
      shownGame(game),
      createMemory(),
      playMsOf(ms),
      UNBLINKING,
      life,
    );
  }

  /** Returns a book that has written the moods of a game a time into play. */
  function bookAt(game: Game, ms: number): MoodBook {
    const book = new MoodBook();
    writeAt(book, game, ms);
    return book;
  }

  it("writes them over in place, the same records in the same map", () => {
    const book = bookAt(OVER_A_GAP, 300);
    const { moods } = book;
    const waiting = moods.get(1);

    writeAt(book, OVER_A_GAP, 400);

    expect(book.moods).toBe(moods);
    expect(moods.get(1)).toBe(waiting);
  });

  it("says none changed where every mood comes out as it was", () => {
    const book = bookAt(OVER_A_GAP, 300);

    expect(writeAt(book, OVER_A_GAP, 300)).toBe(false);
  });

  it("says one changed where one comes out otherwise, and writes it so", () => {
    const book = bookAt(OVER_A_GAP, 0);

    const changed = writeAt(book, OVER_A_GAP, (100 * Math.PI) / 2);

    expect({ changed, rise: book.moods.get(1)?.rise }).toEqual({
      changed: true,
      rise: moodsAt(OVER_A_GAP, (100 * Math.PI) / 2).get(1)?.rise,
    });
  });

  it("lets go of a fuzzball gone from the game, and says so", () => {
    const book = bookAt(OVER_A_GAP, 300);

    const changed = writeAt(book, stickOver("2.2....."), 300);

    expect({ changed, moods: book.moods }).toEqual({
      changed: true,
      moods: moodsAt(stickOver("2.2....."), 300),
    });
  });

  it("sees the pile anew in another life, the tray the same", () => {
    const shown = shownGame(gameOn(NEAR_THE_RIM, null));
    const worriedLife: LifeFeel = {
      ...lifeFor(SPEC_LIFE, true),
      worriedRows: 6,
    };
    const book = new MoodBook();
    const at = playMsOf(0);
    book.write(shown, createMemory(), at, UNBLINKING, lifeFor(SPEC_LIFE, true));

    book.write(shown, createMemory(), at, UNBLINKING, worriedLife);

    expect(book.moods).toEqual(
      moodsOf(shown, createMemory(), at, UNBLINKING, worriedLife),
    );
  });

  it("finds where the clump will land anew as it moves over the same tray", () => {
    const moved = gameOn(["2.2..1.."], {
      shape: "stick-3",
      turn: 0,
      at: { x: 3, y: 0 },
    });
    const book = bookAt(OVER_A_GAP, 300);

    writeAt(book, moved, 300);

    expect(book.moods).toEqual(moodsAt(moved, 300));
  });
});

describe("remember()", () => {
  it("wakes a fuzzball that falls in a chain as its fall lands by the timing its rest carries", () => {
    const timing = { ...PINNED_TIMING, hopMs: 900 };
    const record = restOf([], { cleared: [], falls: [{ ids: [3], by: 2 }] });
    const { falls } = itemAt(beatsOf(record, timing).waves, 0);
    const memory = createMemory();

    remember(
      memory,
      {
        type: "rested",
        record,
        at: stepOf(1000),
        busyUntil: stepOf(1000),
        timing,
      },
      playMsOf(1000),
    );

    expect(memory.wokeAt.get(3)).toBe(1000 + itemAt(falls, 0).landMs);
  });

  it("remembers no shake till one comes, whatever else does", () => {
    const memory = createMemory();

    remember(
      memory,
      {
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
        timing: PINNED_TIMING,
      },
      playMsOf(1000),
    );

    expect(memory.shookAt).toBeNull();
  });

  it("forgets a fuzzball once its row clears", () => {
    const memory = heardRest(
      restedAtStart(),
      restOf([], { cleared: [4], falls: [] }),
      5000,
    );

    expect([memory.wokeAt.has(4), memory.landedAt.has(4)]).toEqual([
      false,
      false,
    ]);
  });

  it("forgets a fuzzball once a shake clears its row", () => {
    const memory = restedAtStart();

    remember(
      memory,
      {
        type: "shook",
        record: {
          falls: [],
          rows: [15],
          cleared: [placedOf(4)],
          settle: [],
          score: 100,
          holesBefore: 1,
        },
        at: stepOf(5000),
        busyUntil: stepOf(6000),
        timing: PINNED_TIMING,
      },
      playMsOf(5000),
    );

    expect([memory.wokeAt.has(4), memory.landedAt.has(4)]).toEqual([
      false,
      false,
    ]);
  });
});
