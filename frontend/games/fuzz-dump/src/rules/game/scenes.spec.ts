import { SCENES, gameOfScene } from "../../testing/scenes";
import { waitingOf } from "../crowd/counts";
import { landingOf } from "../tray/landing";
import { holes, isNearRim } from "../tray/pile";
import type { Game } from "./game";
import { fall, move, turn } from "./moves";
import { usePocket } from "./pocket";
import { drop } from "./rest";
import { shake } from "./shake";

/** Returns how many fuzzballs the clump in play would rest on, and whether snugly. */
function landingNow({ tray, clump }: Game) {
  if (clump === null) {
    throw new Error("The scene has no clump in play.");
  }
  const { restsOn, snug } = landingOf(tray, clump);
  return { restsOn: restsOn.length, snug };
}

/** Returns how many shapes wait in a game's crowd, the next among them. */
function waitingCount(game: Game): number {
  return Object.values(waitingOf(game)).reduce((sum, count) => sum + count);
}

describe("the design's scenes", () => {
  it("a-clump: squeezes a square from the wall where it has no room to turn back", () => {
    const game = gameOfScene("a-clump");
    move(game, 1);
    move(game, 1);
    move(game, 1);
    turn(game, -1);
    move(game, 1);

    const nudge = turn(game, 1);

    expect(nudge).toEqual(SCENES["a-clump"].says.nudge);
  });

  it("where-it-lands: rests on the pile the design says from each place", () => {
    const game = gameOfScene("where-it-lands");
    for (let row = 0; row < 9; row++) {
      fall(game);
    }

    const overAStep = landingNow(game);
    move(game, 1);
    const overARun = landingNow(game);
    move(game, 1);
    move(game, 1);
    const overABump = landingNow(game);
    move(game, -1);
    move(game, -1);
    move(game, -1);
    turn(game, 1);
    move(game, -1);
    const overTheWell = landingNow(game);

    expect([overAStep, overARun, overABump, overTheWell]).toEqual(
      SCENES["where-it-lands"].says.landings,
    );
  });

  it("a-row: clears the row a drop fills", () => {
    const game = gameOfScene("a-row");

    const record = drop(game);

    expect(record?.waves.map(({ rows }) => rows)).toEqual(
      SCENES["a-row"].says.waves,
    );
  });

  it("four-rows: clears 4 rows at once for 8 static, the rest landing 4 rows down", () => {
    const game = gameOfScene("four-rows");
    const { says } = SCENES["four-rows"];

    const record = drop(game);

    expect({
      waves: record?.waves.map(({ rows }) => rows),
      static: game.static,
      fallsBy: [...new Set(record?.waves[0]?.falls.map(({ by }) => by))],
    }).toEqual({
      waves: says.waves,
      static: says.static,
      fallsBy: [says.restFallsBy],
    });
  });

  it("cut-loose: lets the square a cleared row held fall into the gap 2 rows down", () => {
    const game = gameOfScene("cut-loose");
    const { says } = SCENES["cut-loose"];

    const record = drop(game);
    const squareFalls = record?.waves[0]?.falls.filter(({ cells }) =>
      cells.some(({ cell }) => cell.kind === "pink"),
    );

    expect({
      waves: record?.waves.map(({ rows }) => rows),
      squareFallsBy: squareFalls?.map(({ by }) => by),
    }).toEqual({ waves: says.waves, squareFallsBy: [says.squareFallsBy] });
  });

  it("a-chain: fills a second row with what fell, scoring it twice over with 2 more static", () => {
    const game = gameOfScene("a-chain");
    const { says } = SCENES["a-chain"];

    const record = drop(game);
    const second = record?.waves[1];

    expect({
      waves: record?.waves.map(({ rows }) => rows),
      second: { score: second?.score, static: second?.static },
    }).toEqual({ waves: says.waves, second: says.second });
  });

  it("the-shake: closes all 11 holes and clears the 3 rows that fill", () => {
    const game = gameOfScene("the-shake");
    const { says } = SCENES["the-shake"];

    const record = shake(game);

    expect({
      holesBefore: record?.holesBefore,
      rows: record?.rows.length,
      holesAfter: holes(game.tray),
    }).toEqual({
      holesBefore: says.holesBefore,
      rows: says.rows,
      holesAfter: says.holesAfter,
    });
  });

  it("the-pocket: swaps the clump for the stick in the pocket, the pocket used until the stick is placed", () => {
    const game = gameOfScene("the-pocket");
    const { says } = SCENES["the-pocket"];

    usePocket(game);
    const swapped = { clump: game.clump?.shape, pocket: game.pocket };
    const usedBefore = game.pocketUsed;
    drop(game);

    expect({
      swapped,
      usedUntilPlaced: usedBefore,
      usableOncePlaced: !game.pocketUsed,
    }).toEqual({
      swapped: says.swapped,
      usedUntilPlaced: says.usedUntilPlaced,
      usableOncePlaced: says.usableOncePlaced,
    });
  });

  it("waiting: shows 4, 3 and 2 waiting, then a new set joining the last shape left", () => {
    const game = gameOfScene("waiting");

    const counts = [waitingCount(game)];
    drop(game);
    counts.push(waitingCount(game));
    move(game, -1);
    move(game, -1);
    move(game, -1);
    drop(game);
    counts.push(waitingCount(game));
    move(game, 1);
    move(game, 1);
    move(game, 1);
    drop(game);
    counts.push(waitingCount(game));

    expect(counts).toEqual(SCENES.waiting.says.waiting);
  });

  it("near-the-rim: is near the rim until a stick clears 2 rows", () => {
    const game = gameOfScene("near-the-rim");
    const { says } = SCENES["near-the-rim"];
    const nearRim = isNearRim(game.tray);

    const record = drop(game);

    expect({
      nearRim,
      rows: record?.waves.flatMap(({ rows }) => rows).length,
      nearRimAfter: isNearRim(game.tray),
    }).toEqual({
      nearRim: says.nearRim,
      rows: says.rows,
      nearRimAfter: says.nearRimAfter,
    });
  });

  it("game-over: rests the square above the rim, the next has no room, and nothing fills the tray", () => {
    const game = gameOfScene("game-over");
    const { says } = SCENES["game-over"];
    const trayBefore = [...game.tray];

    const record = drop(game);

    expect({
      placed: record?.placed.length,
      over: game.over,
      joinTray: game.tray.filter((cell, place) => cell !== trayBefore[place])
        .length,
      clump: game.clump,
    }).toEqual({
      placed: says.placed,
      over: says.over,
      joinTray: says.joinTray,
      clump: null,
    });
  });

  it("new-shapes: goes up to level 2 with the 10th row, the 2 hooks joining the crowd", () => {
    const game = gameOfScene("new-shapes");
    const { says } = SCENES["new-shapes"];

    const record = drop(game);
    const waiting = waitingOf(game);

    expect({
      levelAfter: record?.levelAfter,
      joined: {
        "hook-right": waiting["hook-right"],
        "hook-left": waiting["hook-left"],
      },
    }).toEqual({ levelAfter: says.levelAfter, joined: says.joined });
  });
});
