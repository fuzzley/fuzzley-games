import { entryOf } from "../../rules/game/arrival";
import { type Game, newGame } from "../../rules/game/game";
import { drop } from "../../rules/game/rest";
import { shownGame } from "../../rules/game/shown";
import { type Cell, placeAt } from "../../rules/tray/tray";
import { gameOn } from "../game_on";
import type { Action } from "../players/play";
import {
  type Breaches,
  GAME_RULES,
  GameWatch,
  playLongGames,
  twinsOf,
  type WatchedRules,
} from "./long_games";

/** A floor row of 3 fuzzballs, ids 1 to 3 from the left wall, for a watch to follow. */
const THREE = ["111....."];

/** A pocket used, which changes nothing on the tray, for a watch to hear. */
const POCKETED: Action = { type: "pocket" };

/** No breach of any check, written out rather than built from the checks' names. */
const NO_BREACHES: Breaches = {
  twoShapes: [],
  nextUnshown: [],
  noFullRow: [],
  freshIds: [],
  restsOnly: [],
  nothingAtEnd: [],
};

/** Returns a game on a tray drawn as rows of digits, with a tee in play where it comes in. */
function gameWith(rows: readonly string[]): Game {
  return gameOn(rows, entryOf("tee"));
}

/**
 * Returns the drop of a game's clump, as an action for a watch to hear.
 *
 * @throws {Error} for a game with no clump to drop.
 */
function droppedIn(game: Game): Action {
  const record = drop(game);
  if (record === null) {
    throw new Error("The game has no clump to drop.");
  }
  return { type: "drop", record };
}

describe("twinsOf()", () => {
  it("gives a game for each other shape in the crowd, it coming next and the next taking its place", () => {
    // Seed 2 deals an elbow next, from a crowd of a stick of 3, a square
    // and a tee.
    const game = newGame(2);

    expect(twinsOf(game)).toEqual([
      { ...game, next: "stick-3", crowd: ["elbow", "square", "tee"] },
      { ...game, next: "square", crowd: ["stick-3", "elbow", "tee"] },
      { ...game, next: "tee", crowd: ["stick-3", "square", "elbow"] },
    ]);
  });

  it("gives one game for a shape however many of it wait, and none for the next's own", () => {
    const game: Game = {
      ...newGame(2),
      next: "elbow",
      crowd: ["tee", "elbow", "tee"],
    };

    expect(twinsOf(game).map(({ next, crowd }) => ({ next, crowd }))).toEqual([
      { next: "tee", crowd: ["elbow", "elbow", "tee"] },
    ]);
  });
});

describe("GameWatch", () => {
  it("watches the game as dealt, and finds nothing in a new game", () => {
    const watch = new GameWatch(newGame(1), "seed 1");

    expect({ states: watch.states, breaches: watch.breaches }).toEqual({
      states: 1,
      breaches: NO_BREACHES,
    });
  });

  it("keeps a breach for a state that shows fewer than 2 shapes waiting", () => {
    const game: Game = { ...newGame(1), crowd: [] };

    const watch = new GameWatch(game, "seed 1");

    expect(watch.breaches.twoShapes).toEqual([
      "seed 1, state 1: showed fewer than 2 shapes waiting",
    ]);
  });

  it("keeps a breach for each shape that, coming next, would change what the game shows", () => {
    // Seed 2 deals an elbow next, from a crowd of a stick of 3, a square
    // and a tee; these rules show the next shape in the pocket.
    const leaky: WatchedRules = {
      ...GAME_RULES,
      shown: (game) => ({ ...shownGame(game), pocket: game.next }),
    };

    const watch = new GameWatch(newGame(2), "seed 2", leaky);

    expect(watch.breaches.nextUnshown).toEqual([
      "seed 2, state 1: showed stick-3 coming next",
      "seed 2, state 1: showed square coming next",
      "seed 2, state 1: showed tee coming next",
    ]);
  });

  it("keeps a breach for a row left full", () => {
    const game = gameWith(["11111111"]);
    const watch = new GameWatch(game, "full");

    watch.heard(POCKETED);

    expect(watch.breaches.noFullRow).toEqual([
      "full, state 2: left a row full after a pocket",
    ]);
  });

  it("keeps a breach for a rest that gives an id given before", () => {
    const game = gameWith(THREE);
    const watch = new GameWatch(game, "again");
    const cell: Cell = { kind: "amber", id: 2 };
    placeAt(game.tray, { x: 4, y: 15 }, cell);

    watch.heard({
      type: "drop",
      record: {
        placed: [{ at: { x: 4, y: 15 }, cell }],
        dropped: 0,
        waves: [],
        levelBefore: 1,
        levelAfter: 1,
        over: false,
      },
    });

    expect(watch.breaches.freshIds).toEqual(["again, state 2: gave 2 again"]);
  });

  it.each([
    {
      what: "a fuzzball no rest put there",
      rows: THREE,
      change: (tray: (Cell | null)[]) => {
        placeAt(tray, { x: 5, y: 15 }, { kind: "blue", id: 9 });
      },
      held: "9 at 5,15",
    },
    {
      what: "a fuzzball that changed its kind",
      rows: THREE,
      change: (tray: (Cell | null)[]) => {
        placeAt(tray, { x: 0, y: 15 }, { kind: "red", id: 1 });
      },
      held: "1 at 0,15",
    },
    {
      what: "a fuzzball that moved to another column",
      rows: THREE,
      change: (tray: (Cell | null)[]) => {
        placeAt(tray, { x: 2, y: 15 }, null);
        placeAt(tray, { x: 3, y: 15 }, { kind: "blue", id: 3 });
      },
      held: "3 at 3,15",
    },
    {
      what: "a fuzzball that rose",
      rows: THREE,
      change: (tray: (Cell | null)[]) => {
        placeAt(tray, { x: 2, y: 15 }, null);
        placeAt(tray, { x: 2, y: 14 }, { kind: "blue", id: 3 });
      },
      held: "3 at 2,14",
    },
    {
      what: "a fuzzball sharing its id",
      rows: ["1.......", "........"],
      change: (tray: (Cell | null)[]) => {
        placeAt(tray, { x: 0, y: 15 }, { kind: "blue", id: 1 });
      },
      held: "1 at 0,15",
    },
  ])("keeps a breach for $what", ({ rows, change, held }) => {
    const game = gameWith(rows);
    const watch = new GameWatch(game, "stray");
    change(game.tray);

    watch.heard(POCKETED);

    expect(watch.breaches.restsOnly).toEqual([`stray, state 2: held ${held}`]);
  });

  it("lets a fuzzball fall in its column", () => {
    const game = gameWith(["1.......", "........"]);
    const watch = new GameWatch(game, "fall");
    placeAt(game.tray, { x: 0, y: 14 }, null);
    placeAt(game.tray, { x: 0, y: 15 }, { kind: "blue", id: 1 });

    watch.heard(POCKETED);

    expect(watch.breaches).toEqual(NO_BREACHES);
  });

  it("finds nothing where the rest that ends the game fills only what it put to rest", () => {
    // Columns 2 to 5 stand full to the rim, so a stick of 4 lying in
    // the sky comes to rest there, and the next clump has no room to
    // come in.
    const game = gameOn(
      Array.from({ length: 14 }, () => "..1111.."),
      entryOf("stick-4"),
    );
    const watch = new GameWatch(game, "end");

    watch.heard(droppedIn(game));

    expect({ over: game.over, breaches: watch.breaches }).toEqual({
      over: true,
      breaches: NO_BREACHES,
    });
  });

  it("keeps a breach where something tried on a game that is over fills its tray", () => {
    const filling: WatchedRules = {
      ...GAME_RULES,
      tries: [
        (game) => {
          placeAt(game.tray, { x: 7, y: 15 }, { kind: "blue", id: 4 });
        },
      ],
    };
    const game = gameWith(THREE);
    const watch = new GameWatch(game, "tried", filling);
    game.over = true;

    watch.heard(POCKETED);

    expect(watch.breaches.nothingAtEnd).toEqual([
      "tried, state 2: filled the tray as a pocket ended the game",
    ]);
  });

  it("keeps a breach where a fuzzball fills the tray as the game ends", () => {
    const game = gameWith(THREE);
    const watch = new GameWatch(game, "filled");
    game.over = true;
    placeAt(game.tray, { x: 7, y: 15 }, { kind: "blue", id: 4 });

    watch.heard(POCKETED);

    expect(watch.breaches.nothingAtEnd).toEqual([
      "filled, state 2: filled the tray as a pocket ended the game",
    ]);
  });
});

describe("playLongGames()", () => {
  it("plays a game for each seed, to its end or the limit, and adds up what they came to", () => {
    // As the sketch's figures have it, the new player's game of seed 7
    // ends at its 33rd clump, and seed 1's runs on past 40.
    const played = playLongGames("new", [7, 1], 40);

    expect({
      games: played.games,
      ended: played.ended,
      clumps: played.clumps,
      breaches: played.breaches,
    }).toEqual({ games: 2, ended: 1, clumps: 33 + 40, breaches: NO_BREACHES });
  });
});
