import { itemAt, keysOf } from "@fz/core/records";
import { gameOn } from "../../testing/game_on";
import { type GoldenGame, goldenGamesOf } from "../../testing/golden";
import { goldenScript, playRests } from "../../testing/replay";
import { entryOf } from "../game/arrival";
import { type Game, newGame } from "../game/game";
import { move, turn } from "../game/moves";
import { usePocket } from "../game/pocket";
import type { PlayEvent } from "../play/events";
import {
  REPORTED_KEYS,
  SAVED_KEYS,
  type SavedKey,
  isSavePoint,
  readGame,
  readSavedGame,
  reportedGameOf,
  savedGameOf,
} from "./saved_game";

/**
 * Where each field of a game is kept: under way and in a bug report, or in
 * a bug report alone. The compiler holds it to every field a game has, an
 * optional one among them, so a field a game gains is kept, or left out on
 * purpose, here.
 */
const KEPT: Readonly<Record<keyof Game, "saved" | "reported">> = {
  tray: "saved",
  clump: "saved",
  crowd: "saved",
  next: "saved",
  pocket: "saved",
  pocketUsed: "saved",
  score: "saved",
  rows: "saved",
  level: "saved",
  static: "saved",
  clumps: "saved",
  shakes: "saved",
  holesShaken: "saved",
  nextId: "saved",
  seed: "saved",
  draws: "saved",
  relaxed: "saved",
  over: "reported",
};

/** Returns the fields of a game kept as a place says, in order. */
function keptAt(...places: readonly string[]): readonly string[] {
  return Object.entries(KEPT)
    .filter(([, place]) => places.includes(place))
    .map(([key]) => key)
    .sort();
}

describe("SAVED_KEYS", () => {
  it("keeps the fields of a game kept under way", () => {
    expect([...SAVED_KEYS].sort()).toEqual(keptAt("saved"));
  });
});

describe("REPORTED_KEYS", () => {
  it("keeps every field of a game", () => {
    expect([...REPORTED_KEYS].sort()).toEqual(keptAt("saved", "reported"));
  });
});

/** A short golden game of the new player's, which shakes once and reaches level 3 in its 79 rests. */
const SHORT = itemAt(goldenGamesOf("new"), 5);

/** A long golden game of the careful player's, who keeps a shape in the pocket. */
const CAREFUL = itemAt(goldenGamesOf("careful"), 0);

/** `SHORT` as it ends, played as commands. */
const SHORT_ENDED = playedTo(SHORT, 1000);

/** `CAREFUL` as it ends, played as commands. */
const CAREFUL_ENDED = playedTo(CAREFUL, 1000);

/** Returns a golden game played as commands for so many rests, or to its end. */
function playedTo(golden: GoldenGame, rests: number): Game {
  return playRests(newGame(golden.seed), rests, goldenScript(golden));
}

/** Returns a game as storage keeps it, written out as JSON and read back. */
function throughStorage(game: Game): Record<string, unknown> {
  return JSON.parse(JSON.stringify(savedGameOf(game))) as Record<
    string,
    unknown
  >;
}

/** Returns a game under way: two clumps at rest in the floor row, ids 1 to 7, a tee in play, a square in the pocket. */
function twoAtRest(): Game {
  const game = gameOn(["1111.111"], entryOf("tee"));
  game.clumps = 2;
  game.nextId = 9;
  game.pocket = "square";
  game.draws = 5;
  return game;
}

/** Returns `twoAtRest()` as storage keeps it, with its tray changed. */
function withTray(change: (tray: unknown[]) => void): Record<string, unknown> {
  const kept = throughStorage(twoAtRest());
  const tray = [...(kept["tray"] as unknown[])];
  change(tray);
  return { ...kept, tray };
}

/**
 * Whether each kind of event changes what a saved game keeps beyond where
 * the clump in play stands. The compiler holds it to every kind of event,
 * so a kind the rules gain is weighed here.
 */
const SAVES: Readonly<Record<PlayEvent["type"], boolean>> = {
  arrived: false,
  moved: false,
  turned: false,
  refused: false,
  stepped: false,
  rested: true,
  shook: true,
  pocketed: true,
  meterFull: false,
  level: false,
  nearRim: false,
  over: false,
};

describe("isSavePoint()", () => {
  it.each(keysOf(SAVES))("says whether a %s event is one", (type) => {
    expect(isSavePoint({ type })).toBe(SAVES[type]);
  });
});

describe("savedGameOf()", () => {
  it("keeps every field of a game under way but whether it is over", () => {
    const game = playedTo(CAREFUL, 40);

    const saved = savedGameOf(game);

    expect({ ...saved, over: false }).toEqual(game);
  });

  it("keeps its tray and crowd as they were, whatever the game does next", () => {
    const game = playedTo(CAREFUL, 40);
    const { tray, crowd } = structuredClone(game);

    const saved = savedGameOf(game);
    playRests(game, 1, goldenScript(CAREFUL));

    expect({ tray: saved?.tray, crowd: saved?.crowd }).toEqual({ tray, crowd });
  });

  it("keeps nothing of a game that is over", () => {
    const game = playedTo(SHORT, 100);

    expect({ over: game.over, saved: savedGameOf(game) }).toEqual({
      over: true,
      saved: null,
    });
  });
});

describe("reportedGameOf()", () => {
  it("carries every field of a game that is over", () => {
    expect({
      over: SHORT_ENDED.over,
      reported: reportedGameOf(SHORT_ENDED),
    }).toEqual({ over: true, reported: SHORT_ENDED });
  });

  it("carries its tray and crowd as they were, whatever the game does next", () => {
    const game = playedTo(SHORT, 40);
    const { tray, crowd } = structuredClone(game);

    const reported = reportedGameOf(game);
    playRests(game, 1, goldenScript(SHORT));

    expect({ tray: reported.tray, crowd: reported.crowd }).toEqual({
      tray,
      crowd,
    });
  });
});

describe("readSavedGame()", () => {
  it("takes up a game as storage kept it", () => {
    const game = playedTo(CAREFUL, 40);

    expect(readSavedGame(throughStorage(game))).toEqual(game);
  });

  it.each([null, "game", [], 3])(
    "drops %j, which no game is kept as",
    (value) => {
      expect(readSavedGame(value)).toBeNull();
    },
  );

  it("drops a game with a field it can't trust", () => {
    expect(
      readSavedGame({ ...throughStorage(twoAtRest()), draws: 4 }),
    ).toBeNull();
  });

  it.each(Array.from({ length: SHORT.moves.length }, (_, rests) => rests))(
    "takes up a short game saved after %i rests, which plays on to the end it would have",
    (rests) => {
      const saved = throughStorage(playedTo(SHORT, rests));

      const takenUp = readSavedGame(saved);

      expect(takenUp && playRests(takenUp, 1000, goldenScript(SHORT))).toEqual(
        SHORT_ENDED,
      );
    },
  );

  it.each([10, 100, 200, 300])(
    "takes up a careful game saved after %i rests, which plays on to the end it would have",
    (rests) => {
      const saved = throughStorage(playedTo(CAREFUL, rests));

      const takenUp = readSavedGame(saved);

      expect(
        takenUp && playRests(takenUp, 1000, goldenScript(CAREFUL)),
      ).toEqual(CAREFUL_ENDED);
    },
  );
});

describe("readGame()", () => {
  it("reads a game kept as the rules could have made it", () => {
    expect(readGame(throughStorage(twoAtRest()), false)).toEqual(twoAtRest());
  });

  it("reads a game saved as the pocket was used and its clump moved and turned", () => {
    const game = twoAtRest();
    usePocket(game);
    move(game, -1);
    turn(game, 1);

    expect(readGame(throughStorage(game), false)).toEqual(game);
  });

  it("reads a game saved with the meter full", () => {
    const game = twoAtRest();
    game.static = 12;

    expect(readGame(throughStorage(game), false)).toEqual(game);
  });

  it("reads a game that is over with no clump in play", () => {
    const kept = { ...throughStorage(twoAtRest()), clump: null };

    expect(readGame(kept, true)).toEqual({
      ...twoAtRest(),
      clump: null,
      over: true,
    });
  });

  it.each<[SavedKey, string, Record<string, unknown>]>([
    ["seed", "a part of a number", { seed: 1.5 }],
    ["score", "below nothing", { score: -1 }],
    ["rows", "written as text", { rows: "0" }],
    ["level", "its rows haven't reached", { level: 2 }],
    ["static", "past a full meter", { static: 13 }],
    ["clumps", "below nothing", { clumps: -1 }],
    ["shakes", "a part of a number", { shakes: 0.5 }],
    ["holesShaken", "not a number", { holesShaken: null }],
    ["relaxed", "no yes or no", { relaxed: "yes" }],
    [
      "crowd",
      "holding a shape that hasn't come in",
      { crowd: ["tee", "zigzag-left"] },
    ],
    ["crowd", "no list", { crowd: "tee" }],
    ["next", "a shape that hasn't come in", { next: "zigzag-left" }],
    ["pocket", "a shape that hasn't come in", { pocket: "zigzag-left" }],
    ["pocketUsed", "no yes or no", { pocketUsed: "no" }],
    [
      "pocketUsed",
      "set with the pocket empty",
      { pocketUsed: true, pocket: null },
    ],
    ["draws", "one more than the shapes dealt", { draws: 6 }],
    ["nextId", "fewer than 3 ids a clump at rest", { nextId: 6 }],
    ["nextId", "more than 4 ids a clump at rest", { nextId: 10 }],
    ["clump", "missing in a game under way", { clump: null }],
    ["clump", "no clump", { clump: "tee" }],
    [
      "clump",
      "with no room",
      { clump: { shape: "square", turn: 0, at: { x: 0, y: 14 } } },
    ],
    [
      "clump",
      "of a shape that hasn't come in",
      { clump: { shape: "zigzag-left", turn: 0, at: { x: 2, y: 0 } } },
    ],
    [
      "clump",
      "at a turn there isn't",
      { clump: { shape: "tee", turn: 4, at: { x: 2, y: 0 } } },
    ],
    [
      "clump",
      "at a part of a column",
      { clump: { shape: "tee", turn: 0, at: { x: 2.5, y: 0 } } },
    ],
    [
      "clump",
      "above the sky, at a part of a row",
      { clump: { shape: "tee", turn: 0, at: { x: 2, y: -3.5 } } },
    ],
    ["clump", "at no square", { clump: { shape: "tee", turn: 0, at: null } }],
  ])("names %s, %s", (field, _how, change) => {
    const kept = { ...throughStorage(twoAtRest()), ...change };

    expect(readGame(kept, false)).toBe(field);
  });

  it.each<[string, Record<string, unknown>]>([
    ["no list", { ...throughStorage(twoAtRest()), tray: "empty" }],
    ["a place short", withTray((tray) => tray.pop())],
    ["a place that is no fuzzball", withTray((tray) => (tray[0] = 3))],
    [
      "a fuzzball of no kind there is",
      withTray((tray) => (tray[120] = { kind: "teal", id: 1 })),
    ],
    [
      "a fuzzball with no id",
      withTray((tray) => (tray[120] = { kind: "blue", id: 0 })),
    ],
    ["two fuzzballs alike", withTray((tray) => (tray[121] = tray[120]))],
    [
      "an id not yet given",
      withTray((tray) => (tray[120] = { kind: "blue", id: 9 })),
    ],
    ["a full row", withTray((tray) => (tray[124] = { kind: "blue", id: 8 }))],
  ])("names the tray, with %s", (_how, kept) => {
    expect(readGame(kept, false)).toBe("tray");
  });
});
