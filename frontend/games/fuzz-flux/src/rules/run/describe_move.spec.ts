import type { Goal } from "../catalog/goals";
import type { KindId } from "../catalog/kinds";
import type { BlastId, MadeId } from "../catalog/specials";
import type { Blast, Bunch, Hit, MoveRecord, Wave } from "../move/record";
import type { GoalSaid } from "./describe";
import { describeMove } from "./describe_move";

/** A goal of 20 blue. */
const BLUE: Goal = { what: "gather", kind: "blue", count: 20 };

/** Returns goals as they are said, each with what it still asks for. */
function goalsLeft(
  goals: readonly Goal[],
  left: readonly number[],
): readonly GoalSaid[] {
  return goals.map((goal, place) => ({ goal, left: left[place] ?? 0 }));
}

/** Returns a wave of a move, gathering, setting off and hitting nothing unless given. */
function waveOf(wave: Partial<Wave> = {}): Wave {
  return {
    number: 1,
    bunches: [],
    blasts: [],
    hits: [],
    falls: [],
    goalsLeft: [],
    ...wave,
  };
}

/** Returns a bunch of a kind, so many fuzzballs big, leaving what is given behind. */
function bunchOf(
  kind: KindId,
  size: number,
  made: MadeId | null = null,
): Bunch {
  return {
    squares: Array.from({ length: size }, (_, square) => square),
    kind,
    makes: made === null ? null : { what: made, square: 0, piece: 0 },
  };
}

/** Returns a blast going off, set off by the move or a bunch unless by another blast. */
function blastOf(what: BlastId, setOffBy: number | null = null): Blast {
  return {
    what,
    square: 0,
    piece: 0,
    kind: null,
    setOffBy,
    wait: 0,
    strikes: [],
  };
}

/** Returns a hit on a piece, struck by a bunch. */
function hitOf(
  what: "uncaged" | "unburred" | "broken" | "ruffled",
  piece: number,
): Hit {
  return { what, square: piece, step: 0, blast: null, piece };
}

/** Returns a knock on a brick, leaving it so many layers. */
function knockOf(piece: number, layersLeft: 1 | 2 | 3): Hit {
  return {
    what: "knocked",
    square: piece,
    step: 1,
    blast: null,
    piece,
    layersLeft,
  };
}

/**
 * Returns what is said of a move, its first wave and what else is given,
 * on a level whose goals are given or else 20 blue, 10 of them left before
 * it, the moves it brought low, if any, and the stars it left to earn, if
 * it put one out of reach.
 */
function said(
  record: Partial<MoveRecord>,
  {
    goals = [BLUE],
    from = [10],
    to = from,
    low = null,
    stars = null,
  }: {
    goals?: readonly Goal[];
    from?: readonly number[];
    to?: readonly number[];
    low?: number | null;
    stars?: number | null;
  } = {},
): string {
  return describeMove(
    {
      swap: { from: 12, to: 13, refused: false },
      waves: [waveOf()],
      burrSpread: null,
      gust: null,
      shuffle: null,
      outcome: "playing",
      ...record,
    },
    goalsLeft(goals, from),
    goalsLeft(goals, to),
    { lowMoves: low, starsToEarn: stars },
  );
}

describe("describeMove", () => {
  it("says a swap refused", () => {
    expect(said({ swap: { from: 0, to: 1, refused: true }, waves: [] })).toBe(
      "That swap makes no bunch.",
    );
  });

  it("says the bunch the swap gathered, what it made and the goal left", () => {
    const wave = waveOf({ bunches: [bunchOf("blue", 4, "dasher-across")] });

    expect(said({ waves: [wave] }, { to: [6] })).toBe(
      "Bunch of 4, blue. Dasher made. 6 blue left.",
    );
  });

  it("says how many bunches the swap gathered, and of what kinds", () => {
    const bunches = [bunchOf("blue", 3), bunchOf("red", 3), bunchOf("blue", 3)];

    expect(said({ waves: [waveOf({ bunches })] })).toBe(
      "3 bunches, blue and red.",
    );
  });

  it.each<[BlastId, string]>([
    ["puffer", "Puffer set off."],
    ["two-dashers", "2 dashers set off."],
    ["wisp-and-dasher-down", "Wisp and dasher set off."],
  ])(
    "says the %s the swap set off, not what it set off in turn",
    (what, words) => {
      const blasts = [blastOf(what), blastOf("dasher-across", 0)];

      expect(said({ waves: [waveOf({ blasts })] })).toBe(words);
    },
  );

  it("says how many specials the swap set off where it set off more than one", () => {
    const blasts = [blastOf("puffer"), blastOf("wisp")];

    expect(said({ waves: [waveOf({ blasts })] })).toBe("2 specials set off.");
  });

  it("says every special the move's bunches made, wave after wave", () => {
    const waves = [
      waveOf({ bunches: [bunchOf("blue", 4, "dasher-down")] }),
      waveOf({
        bunches: [
          bunchOf("red", 4, "dasher-across"),
          bunchOf("red", 4, "wisp"),
        ],
      }),
    ];

    expect(said({ waves })).toBe("Bunch of 4, blue. 2 dashers and wisp made.");
  });

  it("says the goals met, then those left", () => {
    const goals: Goal[] = [BLUE, { what: "dust" }, { what: "cage" }];

    expect(said({}, { goals, from: [3, 9, 2], to: [0, 4, 1] })).toBe(
      "Blue done. 4 dust and 1 cage left.",
    );
  });

  it.each<[Hit, string]>([
    [hitOf("uncaged", 1), "Cage opened."],
    [hitOf("unburred", 1), "Burr brushed off."],
    [knockOf(1, 2), "Brick hit."],
    [hitOf("broken", 1), "Brick broken."],
    [
      { what: "dusted", square: 1, step: 0, blast: null, layersLeft: 0 },
      "Square dusted off.",
    ],
    [{ what: "bedded", square: 1, piece: 1 }, "Sleepyhead put to bed."],
  ])("says the hit %j as %j", (hit, words) => {
    expect(said({ waves: [waveOf({ hits: [hit] })] })).toBe(words);
  });

  it("says each element's hits by the pieces hit", () => {
    const hits: Hit[] = [
      hitOf("uncaged", 1),
      hitOf("uncaged", 2),
      knockOf(4, 2),
      knockOf(4, 1),
    ];

    expect(said({ waves: [waveOf({ hits })] })).toBe(
      "2 cages opened. Brick hit.",
    );
  });

  it("says a brick hit and broken in one move as broken", () => {
    const hits: Hit[] = [knockOf(3, 1), hitOf("broken", 3)];

    expect(said({ waves: [waveOf({ hits })] })).toBe("Brick broken.");
  });

  it("says nothing of a layer of dust off a square still dusty", () => {
    const hits: Hit[] = [
      { what: "dusted", square: 1, step: 0, blast: null, layersLeft: 1 },
    ];

    expect(said({ waves: [waveOf({ hits })] })).toBe("");
  });

  it("leaves a hit to the goal that counts it", () => {
    const goals: Goal[] = [{ what: "cage" }];
    const hits = [hitOf("uncaged", 1)];

    expect(
      said({ waves: [waveOf({ hits })] }, { goals, from: [3], to: [2] }),
    ).toBe("2 cages left.");
  });

  it("says nothing of a fuzzball gathered, a special born or a sleepyhead ruffled", () => {
    const hits: Hit[] = [
      {
        what: "gathered",
        square: 1,
        step: 0,
        blast: null,
        piece: 1,
        kind: "blue",
      },
      hitOf("ruffled", 2),
      { what: "born", square: 3, piece: 3, made: "wisp", kind: "blue" },
    ];

    expect(said({ waves: [waveOf({ hits })] })).toBe("");
  });

  it("says a burr spread, the wind's turn and the fuzzballs shuffled after the move", () => {
    const record: Partial<MoveRecord> = {
      burrSpread: { from: 1, to: 2, piece: 2 },
      gust: { turns: 1, waves: [waveOf({ number: 0 })] },
      shuffle: { moves: [] },
    };

    expect(said(record)).toBe("A burr spread. Wind right. Fuzzballs shuffled.");
  });

  it("says the moves left where the move brought them low", () => {
    expect(said({}, { low: 5 })).toBe("5 moves left.");
  });

  it.each([
    ["2 stars", 2, "2 stars left."],
    ["1 star", 1, "1 star left."],
  ])(
    "says %s left to earn where the move put one out of reach",
    (_, stars, words) => {
      expect(said({}, { stars })).toBe(words);
    },
  );

  it("says a star put out of reach after the moves brought low", () => {
    expect(said({}, { low: 5, stars: 1 })).toBe("5 moves left. 1 star left.");
  });

  it("keeps a star put out of reach before what the swap gathered, in a busy move's 12 words", () => {
    const wave = waveOf({
      bunches: [bunchOf("blue", 3, "puffer")],
      hits: [hitOf("uncaged", 1), hitOf("uncaged", 2), knockOf(3, 1)],
    });

    expect(said({ waves: [wave] }, { to: [6], low: 5, stars: 2 })).toBe(
      "Puffer made. 6 blue left. 5 moves left. 2 stars left.",
    );
  });

  it("says what the player needs most of a busy move, in 12 words", () => {
    const wave = waveOf({
      bunches: [bunchOf("blue", 3, "puffer")],
      blasts: [blastOf("dasher-across")],
      hits: [hitOf("uncaged", 1), hitOf("uncaged", 2), knockOf(3, 1)],
    });
    const record = { waves: [wave], burrSpread: { from: 4, to: 5, piece: 5 } };

    expect(said(record, { to: [6], low: 5 })).toBe(
      "Bunch of 3, blue. Puffer made. 6 blue left. 5 moves left.",
    );
  });
});
