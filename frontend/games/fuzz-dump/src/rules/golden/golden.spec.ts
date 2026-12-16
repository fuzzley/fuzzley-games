import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { squareOf } from "@fz/core/grid";
import {
  GOLDEN_PLAYERS,
  type GoldenStep,
  goldenGamesOf,
  replayGolden,
} from "../../testing/golden";
import { waitingOf } from "../crowd/counts";
import { move, turn } from "../game/moves";
import type { Game } from "../game/game";
import { usePocket } from "../game/pocket";
import { drop } from "../game/rest";
import { SHAKE_COST } from "../game/scoring";
import { shake } from "../game/shake";
import type { KindId } from "../clumps/shapes";
import { COLUMNS } from "../tray/tray";

/** Every player's golden games, each file read once. */
const GOLDEN_GAMES = GOLDEN_PLAYERS.flatMap(goldenGamesOf);

/** Each step of every golden game's replay, a game's steps together, once a spec first asks. */
let replayed: readonly (readonly GoldenStep[])[] | undefined;

/** Returns each step of every golden game's replay, a game's steps together, replaying them the first time it is asked. */
function goldenSteps(): readonly (readonly GoldenStep[])[] {
  replayed ??= GOLDEN_GAMES.map((golden) => {
    const steps: GoldenStep[] = [];
    replayGolden(golden, ({ game, shook, rested }) => {
      steps.push({ game: structuredClone(game), shook, rested });
    });
    return steps;
  });
  return replayed;
}

/**
 * Returns the fuzzballs of a game's steps that no rest put on the tray, or
 * that changed their kind or column, rose, or shared an id, each as its id
 * and square.
 */
function straysOf(steps: readonly GoldenStep[]): readonly string[] {
  const strays: string[] = [];
  const known = new Map<number, { kind: KindId; x: number; y: number }>();
  for (const { game, rested } of steps) {
    for (const { at, cell } of rested?.placed ?? []) {
      known.set(cell.id, { kind: cell.kind, ...at });
    }
    const ids = new Set<number>();
    game.tray.forEach((cell, place) => {
      if (cell === null) {
        return;
      }
      const at = squareOf(place, COLUMNS);
      const was = known.get(cell.id);
      if (
        was?.kind !== cell.kind ||
        was.x !== at.x ||
        at.y < was.y ||
        ids.has(cell.id)
      ) {
        strays.push(`${String(cell.id)} at ${String(at.x)},${String(at.y)}`);
      }
      ids.add(cell.id);
      known.set(cell.id, { kind: cell.kind, ...at });
    });
  }
  return strays;
}

describe("the golden games", { timeout: SIM_TIMEOUT_MS }, () => {
  // Every golden game, played move by move on the rules from its seed,
  // matching every pinned digest.
  it.each(GOLDEN_PLAYERS)(
    "play the %s player's games as the sketch played them",
    (player) => {
      const games = goldenGamesOf(player);

      for (const golden of games) {
        replayGolden(golden);
      }

      expect(games).toHaveLength(10);
    },
  );

  // A fuzzball keeps its id, its kind and its column from the moment it
  // comes to rest, and only falls; and no fuzzball is on the tray that no
  // rest put there, so none comes that no clump brought, one of the six
  // things kept out.
  it("keep each fuzzball's id, kind and column through every fall and shake, and put none on the tray but a rest", () => {
    const steps = goldenSteps();

    const strays = steps.flatMap(straysOf);

    expect({ steps: steps.flat().length > 0, strays }).toEqual({
      steps: true,
      strays: [],
    });
  });

  // No display of the clump to come, one of the six things kept out: the
  // crowd shows 2 shapes or more in every state, so it never tells which
  // comes next.
  it("show 2 shapes waiting or more in every state", () => {
    const steps = goldenSteps().flat();

    const fewer = steps.filter(
      ({ game }) =>
        Object.values(waitingOf(game)).filter((count) => count > 0).length < 2,
    );

    expect({ steps: steps.length > 0, fewer }).toEqual({
      steps: true,
      fewer: [],
    });
  });

  // Nothing filling the board at the end, one of the six things kept out:
  // once a game is over, nothing the player does fills the tray.
  it("fill nothing on the tray once a game is over", () => {
    const ended = goldenSteps()
      .map((steps) => steps.at(-1)?.game)
      .filter((game): game is Game => game?.over === true);
    const changed = ended.filter((game) => {
      const before = [...game.tray];
      game.static = SHAKE_COST;
      move(game, -1);
      turn(game, 1);
      usePocket(game);
      shake(game);
      drop(game);
      return game.tray.some((cell, place) => cell !== before[place]);
    });

    expect({ ended: ended.length > 0, changed }).toEqual({
      ended: true,
      changed: [],
    });
  });
});
