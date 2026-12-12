import { MessageChannel } from "node:worker_threads";
import { waitedWords, waitingWords } from "@fz/dev/queue";
import { recordingPrinter } from "@fz/dev/script";
import { REPORT_API } from "../src/testing/report_api";
import {
  type CarefulFigures,
  type GameFigures,
  type LevelFigures,
  type ReportApi,
  type ReportDeal,
  type ReportLevel,
  LEVEL_DEALS,
  REPORT_DEALS,
  UNCLEARED,
  figuresOf,
  playedLevel,
} from "./report_levels_figures.mjs";
import { TABLE_HEAD, differencesOf, rowOf } from "./report_levels_format.mjs";
import {
  type ReportIo,
  loadReportApi,
  playOnThreads,
  run,
  serveReportJobs,
} from "./report-levels.mjs";

/** The moves the casual player's 4 games on a made-up level's deal use, by the deal's seed: a quarter of the 120 games of 160 that use 5 moves or fewer at each place, so that 5 moves clear 75 in 100. */
function casualMovesOn(seed: number): readonly number[] {
  if (seed <= 10) return [5, 5, 5, 5];
  if (seed <= 20) return [5, 5, 5, 6];
  if (seed <= 30) return [5, 5, 6, 6];
  return [4, 5, 5, UNCLEARED];
}

/** The careful player's game on each made-up deal: cleared in 3 moves, of 3 waves, 1 wave and 2, with 2 specials made and, on the first deal alone, 2 shuffles, its wind never turning. */
function carefulOn({ seed }: ReportDeal): CarefulFigures {
  return {
    cleared: true,
    used: 3,
    waves: [3, 1, 2],
    specials: 2,
    shuffles: seed === 1 ? 2 : 0,
    gusts: [],
  };
}

/** Returns a game that used so many moves, or didn't clear its level for {@link UNCLEARED}. */
function gameOf(used: number): GameFigures {
  return used === UNCLEARED
    ? { cleared: false, used: 99 }
    : { cleared: true, used };
}

/** The deals a made-up level's games set: those the casual player clears 3 times in 4 in 5 moves, from 11 on, but 12, which no proof clears. */
const SET_DEALS = [11, 13, 14, 15, 16, 17, 18, 19];

/** What a made-up level's file keeps, as its games set it. */
const AS_SET = { moves: 5, deals: SET_DEALS, stars: [0, 1, 2] };

/** Made-up levels: two in a set, and one in another, each kept as its games set it. */
const MADE_UP: readonly ReportLevel[] = [
  { number: 1, set: { id: "first" }, data: { name: "Opener", ...AS_SET } },
  { number: 2, set: { id: "first" }, data: { name: "Middle", ...AS_SET } },
  { number: 3, set: { id: "second" }, data: { name: "Closer", ...AS_SET } },
];

/**
 * Returns the made-up levels' API, each asking to be cleared 75 times in
 * 100, its games as {@link casualMovesOn} and {@link carefulOn} play, and
 * the proof's line on a deal as many moves as its seed is past 10, or none
 * on deal 12 or in other moves than 5, but as handed others.
 */
function apiOf(given: Partial<ReportApi> = {}): ReportApi {
  return {
    levels: MADE_UP,
    asked: () => 75,
    casualGames: ({ seed }) => casualMovesOn(seed).map(gameOf),
    careful: carefulOn,
    proof: ({ moves, seed }) =>
      seed === 12 || moves !== 5
        ? null
        : Array.from({ length: seed - 10 }, () => ({ from: 0, to: 1 })),
    ...given,
  };
}

/** A made-up level's row of the table, as its games play it. */
const PLAYED_ROW =
  "| 1 | Opener | 5 | 75% | 75% | 100% | 5 | 3 | 6 | 9 | 8 | 75% | 75% to 75% | 50% to 100% | 1, 2 | 2.00 | 3 | 2.0 | 0.05 | - |";

/** Pinned Markdown header lines of the report table. */
const PINNED_TABLE_HEAD: readonly string[] = [
  "| # | Level | Moves | Asked | Casual | Careful | Casual's middle | Careful's middle | Proof's middle | Proof's longest | Deals | Casual on its deals | Its deals range | All 40 deals range | Moves to spare for 2 and 3 stars | Waves a move | Most waves | Specials a game | Shuffles a game | Turns of the wind that move a fuzzball |",
  "| - | ----- | ----- | ----- | ------ | ------- | --------------- | ---------------- | -------------- | --------------- | ----- | ------------------- | --------------- | ------------------ | -------------------------------- | ------------ | ---------- | --------------- | --------------- | -------------------------------------- |",
];

/** Pinned report rows for levels 1 and 2, verified end-to-end on worker threads. */
const PINNED_LEVEL_ROWS: Readonly<Record<number, string>> = {
  1: "| 1 | Three's company | 14 | 99% | 99% | 100% | 7 | 5 | 4 | 4 | 8 | 100% | 100% to 100% | 88% to 100% | 4, 9 | 2.12 | 9 | 3.5 | 0.00 | - |",
  2: "| 2 | Four across | 18 | 99% | 100% | 100% | 10 | 7 | 4 | 6 | 8 | 100% | 100% to 100% | 88% to 100% | 5, 11 | 2.14 | 8 | 4.5 | 0.00 | - |",
};

/** Says what a spec's queue heard: how many runs joined it and left it, and how many levels were played by the time a run left it. */
interface Queued {
  joined: number;
  left: number;
  playedOnLeaving: number;
}

/** Returns what a spec's queue has heard before any run joins it. */
function heardNothing(): Queued {
  return { joined: 0, left: 0, playedOnLeaving: 0 };
}

/**
 * Returns the code the script exits with for a command line, over an API,
 * playing in this thread unless handed another way and taking its turn in
 * the queue at once, after the runs ahead it is handed, with what it
 * printed, the levels it played in this thread, and what the queue heard.
 */
async function ran(
  args: readonly string[],
  {
    api = apiOf(),
    ahead = [],
    play,
    queued = heardNothing(),
  }: {
    api?: ReportApi;
    ahead?: readonly number[];
    play?: NonNullable<ReportIo["play"]>;
    queued?: Queued;
  } = {},
): Promise<{
  code: number;
  out: readonly string[];
  err: readonly string[];
  levels: readonly number[];
  queued: Queued;
}> {
  const levels: number[] = [];
  const printer = recordingPrinter();
  const code = await run(args, {
    load: () => Promise.resolve(api),
    play:
      play ??
      ((given) => {
        levels.push(...given);
        return Promise.resolve(given.map((level) => playedLevel(api, level)));
      }),
    queue: (_, onWait) => {
      queued.joined++;
      for (const runs of ahead) onWait(runs);
      return Promise.resolve(() => {
        queued.left++;
        queued.playedOnLeaving = levels.length;
      });
    },
    now: () => 0,
    ...printer,
  });
  return { code, out: printer.out, err: printer.err, levels, queued };
}

/** Returns the made-up levels, the one numbered so keeping in its file what a change says. */
function keeping(
  number: number,
  kept: Partial<ReportLevel["data"]>,
): readonly ReportLevel[] {
  return MADE_UP.map((level) =>
    level.number === number
      ? { ...level, data: { ...level.data, ...kept } }
      : level,
  );
}

describe("figuresOf", () => {
  it("sets a level's moves to the fewest that let the casual player clear it as often as it asks, the game at the share's place taking them", () => {
    const { moves, casual, casualMiddle } = figuresOf(apiOf(), MADE_UP[0]!);

    expect({ moves, casual, casualMiddle }).toEqual({
      moves: 5,
      casual: 0.75,
      casualMiddle: 5,
    });
  });

  it("never sets fewer moves than the careful player needs 3 times in 4, and one to spare", () => {
    const api = apiOf({
      careful: (deal) => ({ ...carefulOn(deal), used: deal.seed }),
    });

    const { moves, careful, carefulMiddle } = figuresOf(api, MADE_UP[0]!);

    expect({ moves, careful, carefulMiddle }).toEqual({
      moves: 32,
      careful: 0.8,
      carefulMiddle: 21,
    });
  });

  it("plays every game on its own deal, dealt moves to spare, the casual player's on each and the careful player's", () => {
    const casual: ReportDeal[] = [];
    const careful: ReportDeal[] = [];
    const api = apiOf({
      casualGames: (deal) => {
        casual.push(deal);
        return casualMovesOn(deal.seed).map(gameOf);
      },
      careful: (deal) => {
        careful.push(deal);
        return carefulOn(deal);
      },
    });

    figuresOf(api, MADE_UP[1]!);

    const deals = Array.from({ length: REPORT_DEALS }, (_, at) => ({
      level: 2,
      moves: 99,
      seed: at + 1,
    }));
    expect({ casual, careful }).toEqual({ casual: deals, careful: deals });
  });

  it("sets the deals the casual player clears nearest as often as the level asks, each proven in its moves, the lower seed first of two as near", () => {
    const { deals, dealRates, proofs, rates } = figuresOf(apiOf(), MADE_UP[0]!);

    expect({ deals, dealRates, proofs, rates }).toEqual({
      deals: SET_DEALS,
      dealRates: SET_DEALS.map(() => 0.75),
      proofs: [1, 3, 4, 5, 6, 7, 8, 9],
      rates: [1, 0.75, 0.5, 0.75].flatMap((rate) =>
        Array.from({ length: 10 }, () => rate),
      ),
    });
  });

  it("sets the third star at the moves the careful player's middle game leaves to spare, and the second at half of them", () => {
    const api = apiOf({
      careful: (deal) => ({ ...carefulOn(deal), used: 1 }),
    });

    const { moves, stars } = figuresOf(api, MADE_UP[0]!);

    expect({ moves, stars }).toEqual({ moves: 5, stars: [0, 2, 4] });
  });

  it("asks a move to spare at least of each star after the first", () => {
    const api = apiOf({
      careful: (deal) => ({ ...carefulOn(deal), used: 9 }),
    });

    const { moves, stars } = figuresOf(api, MADE_UP[0]!);

    expect({ moves, stars }).toEqual({ moves: 10, stars: [0, 1, 1] });
  });

  it("counts the careful player's waves a move, the most of them, and its specials and shuffles a game", () => {
    const { wavesAMove, mostWaves, specialsAGame, shufflesAGame } = figuresOf(
      apiOf(),
      MADE_UP[0]!,
    );

    expect({ wavesAMove, mostWaves, specialsAGame, shufflesAGame }).toEqual({
      wavesAMove: 2,
      mostWaves: 3,
      specialsAGame: 2,
      shufflesAGame: 0.05,
    });
  });

  it("counts the wind's turns after the careful player's moves, and those that moved a fuzzball", () => {
    const api = apiOf({
      careful: (deal) => ({ ...carefulOn(deal), gusts: [0, 3, 0, 1] }),
    });

    const { gusts, gustsThatMove } = figuresOf(api, MADE_UP[0]!);

    expect({ gusts, gustsThatMove }).toEqual({ gusts: 160, gustsThatMove: 80 });
  });
});

describe("playedLevel", () => {
  it("throws, naming the level, where playing it fails", () => {
    expect(() => playedLevel(apiOf(), 4)).toThrow("Playing level 4 failed.");
  });
});

describe("report_levels_format", () => {
  it("exports the pinned Markdown table header", () => {
    expect(TABLE_HEAD).toEqual(PINNED_TABLE_HEAD);
  });

  it("formats a level's figures as a Markdown table row", () => {
    const figures = figuresOf(apiOf(), MADE_UP[0]!);

    expect(rowOf(MADE_UP[0]!, figures)).toBe(PLAYED_ROW);
  });

  it("reports no differences when a level file matches its figures", () => {
    const figures = figuresOf(apiOf(), MADE_UP[0]!);

    expect(differencesOf(MADE_UP[0]!, figures)).toEqual([]);
  });

  it("reports differences for mismatched moves, stars, and deals", () => {
    const figures = figuresOf(apiOf(), MADE_UP[1]!);
    const drifted = keeping(2, {
      moves: 6,
      stars: [0, 2, 3],
      deals: [11, 12],
    })[1]!;

    expect(differencesOf(drifted, figures)).toEqual([
      "Level 2, Middle: its games set 5 moves, where its file keeps 6.",
      "Level 2, Middle: its games set its stars at 0, 1 and 2 moves to spare, where its file keeps 0, 2 and 3.",
      "Level 2, Middle: its games set the deals 11, 13, 14, 15, 16, 17, 18 and 19, where its file keeps 11 and 12.",
    ]);
  });
});

describe("serveReportJobs", () => {
  it("posts back the played figures for each level job received on the port in turn", async () => {
    const { port1, port2 } = new MessageChannel();
    const api = apiOf();
    try {
      serveReportJobs(port2, api);
      const replies = new Promise<unknown[]>((resolve) => {
        const received: unknown[] = [];
        port1.on("message", (value) => {
          received.push(value);
          if (received.length === 2) resolve(received);
        });
      });

      port1.postMessage({ level: 1 });
      port1.postMessage({ level: 2 });

      await expect(replies).resolves.toEqual([
        playedLevel(api, 1),
        playedLevel(api, 2),
      ]);
    } finally {
      port1.close();
      port2.close();
    }
  });
});

describe("run", () => {
  it("prints the report table, a level a row, and exits with 0 where each level's file keeps what its games set", async () => {
    const { code, out } = await ran([]);

    expect({ code, rows: out.slice(2) }).toEqual({
      code: 0,
      rows: [
        PLAYED_ROW,
        PLAYED_ROW.replace("| 1 | Opener |", "| 2 | Middle |"),
        PLAYED_ROW.replace("| 1 | Opener |", "| 3 | Closer |"),
      ],
    });
  });

  it("heads the table with every pinned column, including the wind's column", async () => {
    const { out } = await ran([]);

    expect(out.slice(0, 2)).toEqual(PINNED_TABLE_HEAD);
  });

  it("writes in the wind's column the share of its turns that moved a fuzzball, in whole times in 100, and how many times in how many", async () => {
    const api = apiOf({
      careful: (deal) => ({
        ...carefulOn(deal),
        gusts: deal.seed === 1 ? [0, 2] : [0],
      }),
    });

    const { out } = await ran([], { api });

    expect(out[2]).toBe(PLAYED_ROW.replace(/ - \|$/, " 2% (1 of 41) |"));
  });

  it("says under the table where a level's file keeps other moves, stars or deals than its games set, and exits with 1", async () => {
    const api = apiOf({
      levels: keeping(2, { moves: 6, stars: [0, 2, 3], deals: [11, 12] }),
    });

    const { code, out } = await ran([], { api });

    expect({ code, under: out.slice(5) }).toEqual({
      code: 1,
      under: [
        "",
        "Level 2, Middle: its games set 5 moves, where its file keeps 6.",
        "Level 2, Middle: its games set its stars at 0, 1 and 2 moves to spare, where its file keeps 0, 2 and 3.",
        "Level 2, Middle: its games set the deals 11, 13, 14, 15, 16, 17, 18 and 19, where its file keeps 11 and 12.",
      ],
    });
  });

  it("says where a level has fewer deals proven than it needs, and writes a dash for the proofs of one with none", async () => {
    const api = apiOf({ proof: () => null });

    const { code, out } = await ran(["--set", "second"], { api });

    expect({ code, row: out[2], under: out.slice(3) }).toEqual({
      code: 1,
      row: "| 3 | Closer | 5 | 75% | 75% | 100% | 5 | 3 | - | - | 0 | - | - | 50% to 100% | 1, 2 | 2.00 | 3 | 2.0 | 0.05 | - |",
      under: [
        "",
        `Level 3, Closer: 0 of its 40 deals are proven in 5 moves, short of ${String(LEVEL_DEALS)}.`,
      ],
    });
  });

  it("plays only a set's levels for --set", async () => {
    const { levels, out } = await ran(["--set", "first"]);

    expect({ levels, rows: out.length }).toEqual({ levels: [1, 2], rows: 4 });
  });

  it("says how many runs it waits for in the queue, and how long it waited, before it plays anything, and leaves once it has played every level", async () => {
    const { out, queued } = await ran(["--set", "second"], { ahead: [2, 1] });

    expect({ printed: out.slice(0, 3), queued }).toEqual({
      printed: [waitingWords(2), waitingWords(1), waitedWords(0)],
      queued: { joined: 1, left: 1, playedOnLeaving: 1 },
    });
  });

  it("leaves the queue where playing fails", async () => {
    const queued = heardNothing();
    const play = (): Promise<never> =>
      Promise.reject(new Error("A thread failed."));

    const outcome = ran([], { play, queued });

    await expect(outcome).rejects.toThrow("A thread failed.");
    expect(queued).toEqual({ joined: 1, left: 1, playedOnLeaving: 0 });
  });

  it("throws, naming the level, where one comes back unplayed", async () => {
    const api = apiOf();
    const play: NonNullable<ReportIo["play"]> = (levels) =>
      Promise.resolve(levels.slice(1).map((level) => playedLevel(api, level)));

    const outcome = ran([], { api, play });

    await expect(outcome).rejects.toThrow("Level 1 came back unplayed.");
  });

  it("prints the usage asked for and exits with 0, playing nothing", async () => {
    const { code, out, levels, queued } = await ran(["--help"]);

    expect({ code, out, levels, joined: queued.joined }).toEqual({
      code: 0,
      out: [expect.stringMatching(/^Usage: yarn report:levels/) as unknown],
      levels: [],
      joined: 0,
    });
  });

  it.each([
    [
      ["--set", "third"],
      /^--set takes "first" or "second", not "third"\.\n\nUsage:/,
    ],
    [["--seeds", "20"], /^Unknown option '--seeds'/],
  ])(
    "prints what is wrong with %j as an error, and exits with 2, playing nothing",
    async (args, says) => {
      const { code, err, levels, queued } = await ran(args);

      expect({ code, err, levels, joined: queued.joined }).toEqual({
        code: 2,
        err: [expect.stringMatching(says) as unknown],
        levels: [],
        joined: 0,
      });
    },
  );
});

describe("the threads", () => {
  it("returns an empty list without spawning threads when given no levels", async () => {
    await expect(playOnThreads([])).resolves.toEqual([]);
  });

  it("loads the game's API, of the report's type, through Vite", async () => {
    const api: ReportApi = REPORT_API;

    const loaded = await loadReportApi();

    expect({
      levels: loaded.levels.length,
      asked: loaded.asked(1),
    }).toEqual({ levels: api.levels.length, asked: api.asked(1) });
  });

  it("plays the levels on a pool of threads, each loading the game's API through Vite, and returns their figures in the levels' order, matching each one's pinned row and file targets", async () => {
    const played = await playOnThreads([2, 1], 2);

    expect(
      played.map((figures) => {
        const level = REPORT_API.levels[figures.number - 1]!;
        const { moves, stars, deals } = figures;
        return { row: rowOf(level, figures), data: { moves, stars, deals } };
      }),
    ).toEqual(
      [2, 1].map((number) => {
        const { moves, stars, deals } = REPORT_API.levels[number - 1]!.data;
        return {
          row: PINNED_LEVEL_ROWS[number],
          data: { moves, stars, deals },
        };
      }),
    );
  }, 60_000);

  it("rejects, naming the level, where a thread fails to play it, stopping the threads still playing", async () => {
    const played: Promise<readonly LevelFigures[]> = playOnThreads([99, 1], 2);

    await expect(played).rejects.toThrow("Playing level 99 failed.");
  }, 30_000);
});
