import { SCENES, gameOfScene } from "../../testing/scenes";
import type { RestRecord, ShakeRecord, Wave } from "../game/records";
import { drop } from "../game/rest";
import { shake } from "../game/shake";
import { PINNED_TIMING, type Timing } from "../timing";
import type { Fall } from "../tray/tray";
import { beatsOf, groupFallMsOf, nodOffMs } from "./beats";

/** A timing whose every beat is far from the pinned one's, so one read from the pinned timing in its place shows. */
const TUNED: Timing = {
  ...PINNED_TIMING,
  firstWaveAfterMs: 500,
  sparkSquareMs: 100,
  frizzHoldMs: 300,
  hopMs: 700,
  beforeFallMs: 11,
  groupFallMsByRows: [1000, 2000, 3000, 4000],
  betweenWavesMs: 900,
  entryMs: 7,
  rattleMs: 2000,
  letGoWithinMs: 3000,
  afterTumbleMs: 13,
  nodOffSquareMs: 10,
  nodOffTailMs: 3,
};

/** Returns a fall of fuzzballs, by their ids, so many rows. */
function fallOf(ids: readonly number[], by: number): Fall {
  return {
    cells: ids.map((id) => ({
      at: { x: id, y: 10 },
      cell: { kind: "red", id },
    })),
    by,
  };
}

/** Returns a wave of one row, with what it cut loose. */
function waveOf(falls: readonly Fall[]): Wave {
  return { rows: [15], cleared: [], falls, score: 100, static: 1 };
}

/** Returns a rest's record, with the waves of its chain. */
function restOf(waves: readonly Wave[]): RestRecord {
  return {
    placed: [],
    dropped: 0,
    waves,
    levelBefore: 1,
    levelAfter: 1,
    over: false,
  };
}

/** Returns a shake's record, with its fuzzballs' tumbles and its rows. */
function shakeOf(falls: readonly Fall[], rows: readonly number[]): ShakeRecord {
  return { falls, rows, cleared: [], settle: [], score: 0, holesBefore: 0 };
}

/**
 * Returns when a record readies the next clump, and that time rounded up to
 * 10 ms, as the design gives the times it measured in the sketch's page.
 */
function readyOf(
  record: RestRecord | ShakeRecord | null,
): { ms: number; rounded: number } | null {
  if (record === null) {
    return null;
  }
  const { readyAfterMs } = beatsOf(record, PINNED_TIMING);
  return { ms: readyAfterMs, rounded: Math.ceil(readyAfterMs / 10) * 10 };
}

describe("beatsOf()", () => {
  describe("the design's five figures, to the next clump's fall", () => {
    it("readies the next clump 90 ms after a rest that fills no row", () => {
      expect(beatsOf(restOf([]), PINNED_TIMING).readyAfterMs).toBe(90);
    });

    // The waits the arithmetic of the sketch's view.mjs comes to, each the
    // design's figure once rounded up to 10 ms.
    it.each([
      ["a-row", 785],
      ["four-rows", 875],
      ["a-chain", 1464],
    ] as const)(
      "readies it after the drop of %s in %i ms, the design's figure rounded",
      (name, ms) => {
        const record = drop(gameOfScene(name));

        expect(readyOf(record)).toEqual({
          ms,
          rounded: SCENES[name].says.readyAfterMs,
        });
      },
    );

    it("readies it after the-shake's shake in 1,558 ms, the design's figure rounded", () => {
      const record = shake(gameOfScene("the-shake"));

      expect(readyOf(record)).toEqual({
        ms: 1558,
        rounded: SCENES["the-shake"].says.readyAfterMs,
      });
    });
  });

  it("starts a rest's first wave 50 ms in, clears 80 ms later, and lets fall 430 ms after it starts", () => {
    const beats = beatsOf(restOf([waveOf([fallOf([1, 2], 1)])]), PINNED_TIMING);

    // 8 squares of static at 20 ms, the 80 ms frizz, the 150 ms hop and 40 ms more.
    expect(beats).toEqual({
      tumble: null,
      waves: [
        {
          startMs: 50,
          clearMs: 130,
          fallMs: 480,
          falls: [{ fromMs: 480, landMs: 605 }],
          landMs: 605,
        },
      ],
      readyAfterMs: 785,
    });
  });

  it("lets a group fall by the table, and a fuzzball that falls again wait until it has landed", () => {
    const beats = beatsOf(
      restOf([waveOf([fallOf([1], 1), fallOf([2], 3), fallOf([1, 3], 2)])]),
      PINNED_TIMING,
    );

    expect(beats.waves[0]?.falls).toEqual([
      { fromMs: 480, landMs: 605 },
      { fromMs: 480, landMs: 669 },
      { fromMs: 605, landMs: 764 },
    ]);
  });

  it("lands a wave that cut nothing loose as its fall would start", () => {
    const beats = beatsOf(restOf([waveOf([])]), PINNED_TIMING);

    expect({
      landMs: beats.waves[0]?.landMs,
      readyAfterMs: beats.readyAfterMs,
    }).toEqual({ landMs: 480, readyAfterMs: 660 });
  });

  it("starts each wave of a chain 90 ms after the last has landed", () => {
    const beats = beatsOf(
      restOf([waveOf([fallOf([1], 1)]), waveOf([fallOf([2], 1)])]),
      PINNED_TIMING,
    );

    expect(beats.waves.map(({ startMs, landMs }) => [startMs, landMs])).toEqual(
      [
        [50, 605],
        [695, 1250],
      ],
    );
  });

  it("lets a shake's fuzzballs tumble once the 260 ms rattle ends, each letting go within 220 ms and landing its fall after", () => {
    const beats = beatsOf(
      shakeOf([fallOf([1], 1), fallOf([2], 4)], []),
      PINNED_TIMING,
    );

    // The last lands at 260 + 220 + 215, and the pile rests 120 ms after.
    expect(beats).toEqual({
      tumble: { letGoMs: 260, landMs: 695 },
      waves: [],
      readyAfterMs: 905,
    });
  });

  it("rattles a shake that tumbles nothing, and readies the next clump 120 and 90 ms after", () => {
    const beats = beatsOf(shakeOf([], []), PINNED_TIMING);

    expect({
      tumble: beats.tumble,
      readyAfterMs: beats.readyAfterMs,
    }).toEqual({ tumble: { letGoMs: 260, landMs: 260 }, readyAfterMs: 470 });
  });

  it("clears the rows a shake fills as one wave, 120 ms after the tumble lands", () => {
    const beats = beatsOf(shakeOf([fallOf([1], 1)], [14, 15]), PINNED_TIMING);

    expect(beats.waves).toEqual([
      {
        startMs: 725,
        clearMs: 805,
        fallMs: 1155,
        falls: [],
        landMs: 1155,
      },
    ]);
  });

  it("reckons each beat of a rest's wave by a timing handed in", () => {
    const beats = beatsOf(restOf([waveOf([fallOf([1, 2], 1)])]), TUNED);

    // 8 squares of static at 100 ms, the 300 ms frizz, the 700 ms hop and
    // 11 ms more; a fall of 1,000 ms; then 900 ms and 7 ms of entry.
    expect(beats).toEqual({
      tumble: null,
      waves: [
        {
          startMs: 500,
          clearMs: 800,
          fallMs: 2311,
          falls: [{ fromMs: 2311, landMs: 3311 }],
          landMs: 3311,
        },
      ],
      readyAfterMs: 4218,
    });
  });

  it("reckons a shake's tumble, and the wave of the rows it fills, by a timing handed in", () => {
    const beats = beatsOf(shakeOf([fallOf([1], 2)], [14, 15]), TUNED);

    // The tumble lands at 2,000 + 3,000 + 2,000, and its wave starts 13 ms after.
    expect(beats).toEqual({
      tumble: { letGoMs: 2000, landMs: 7000 },
      waves: [
        {
          startMs: 7013,
          clearMs: 7313,
          fallMs: 8824,
          falls: [],
          landMs: 8824,
        },
      ],
      readyAfterMs: 9731,
    });
  });
});

describe("nodOffMs()", () => {
  it("lets the pile nod off out to the tray's far corner, 45 ms a square, and 500 ms more", () => {
    // The corner is 4 across and 14 down from where clumps come in: 14.56 squares.
    expect(nodOffMs(PINNED_TIMING)).toBe(1156);
  });

  it("lets it nod off by a timing handed in", () => {
    // 14.56 squares at 10 ms, rounded up, and 3 ms more.
    expect(nodOffMs(TUNED)).toBe(149);
  });
});

describe("groupFallMsOf()", () => {
  it.each([
    [1, 125],
    [4, 215],
    [15, 436],
  ])("lets a group fall %i rows in %i ms", (rows, ms) => {
    expect(groupFallMsOf(rows, PINNED_TIMING)).toBe(ms);
  });

  it("lets a group fall by the table of a timing handed in", () => {
    expect(groupFallMsOf(3, TUNED)).toBe(3000);
  });
});
