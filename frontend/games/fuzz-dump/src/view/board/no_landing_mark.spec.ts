// One of the six things kept out: no mark where a clump will land. In any
// state, the frame draws nothing in an empty square but the clump in play's
// own fuzzballs, and the lanes it lights are whole columns from the rim to
// the floor, those under the clump.

import { squareOf } from "@fz/core/grid";
import { createRandom } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import type { Point } from "@fz/phaser/shapes";
import { viewport } from "@fz/phaser/testing/pure";
import { type Clump, TURNS, squaresOf } from "../../rules/clumps/clump";
import { KIND_IDS, SHAPE_IDS } from "../../rules/clumps/shapes";
import { newGame } from "../../rules/game/game";
import { SHAKE_COST } from "../../rules/game/scoring";
import { type ShownGame, shownGame } from "../../rules/game/shown";
import { fits } from "../../rules/tray/landing";
import {
  type Cell,
  COLUMNS,
  ROWS,
  SKY_ROWS,
  type Tray,
} from "../../rules/tray/tray";
import {
  GOLDEN_PLAYERS,
  type GoldenPlayer,
  goldenGamesOf,
  replayGolden,
} from "../../testing/golden";
import { gameOn } from "../../testing/game_on";
import { SCENE_NAMES, gameOfScene } from "../../testing/scenes";
import { PINNED_FEEL } from "../timeline/feel";
import { partsOf } from "../timeline/parts";
import {
  AT_REST,
  type LiveEffect,
  type TimelineSample,
  type TrackSample,
} from "../timeline/sample";
import type { Place, TimelineEffect } from "../timeline/timeline";
import { clumpFuzzballId } from "./clump_ids";
import { type EffectDraw, type Frame, frameOf } from "./frame";
import { layoutOf } from "./layout";

/** The board the frames are worked out on: a phone held upright. */
const LAYOUT = layoutOf(viewport(390, 844, 3));

/** A game with nothing on the board: no fuzzball, no clump in play and an empty meter. */
const EMPTY: ShownGame = shownGame(gameOn([], null));

/** How many random states are looked at. */
const RANDOM_STATES = 400;

/** A state of the game and the moment under way, as the frame is worked out from. */
interface State {
  readonly game: ShownGame;
  readonly sample: TimelineSample;
}

/** Describes what a frame draws on the board, in squares from the sky's top left. */
interface Drawn {
  /** Each fuzzball as its id and middle, by id. */
  readonly fuzzballs: readonly string[];
  /** Each effect drawn on the sky or the tray, as what it is and its places. */
  readonly effectsOnSquares: readonly string[];
  /** Each lit lane that isn't a whole column under the clump in play, as its column and the rows it runs. */
  readonly strayLanes: readonly string[];
}

/** Returns a fuzzball written short, as its id and its middle in squares. */
function fuzzballAt(id: number, x: number, y: number): string {
  return `#${String(id)} at ${String(x)}, ${String(y)}`;
}

/** Returns a lane written short, as its column and the rows it runs from and to. */
function laneOf(column: number, from: number, to: number): string {
  return `column ${String(column)} rows ${String(from)} to ${String(to)}`;
}

/** Returns what a state's frame draws on the board. */
function drawnIn({ game, sample }: State): Drawn {
  const frame = frameOf({ game, layout: LAYOUT, sample, moods: new Map() });
  return {
    fuzzballs: byId(frame).map(({ id, x, y }) =>
      fuzzballAt(id, ...inSquares({ x, y })),
    ),
    effectsOnSquares: frame.effects
      .filter((effect) => pointsOf(effect).some(onSquares))
      .map((effect) => {
        const places = pointsOf(effect).map((point) => inSquares(point));
        return `${effect.what} at ${places.join(" ")}`;
      }),
    strayLanes: strayLanesOf(frame, game),
  };
}

/** Returns a place on the canvas in squares from the sky's top left. */
function inSquares({ x, y }: Point): [number, number] {
  const { squares, square } = LAYOUT;
  return [(x - squares.x) / square, (y - squares.y) / square];
}

/** Returns each lane a frame lights that isn't a whole column from the rim to the floor under the clump in play. */
function strayLanesOf(frame: Frame, game: ShownGame): readonly string[] {
  const under = new Set(
    game.clump === null ? [] : squaresOf(game.clump).map(({ x }) => x),
  );
  return LAYOUT.lanes
    .filter((_, index) => frame.lanesLit[index])
    .map((lane) => {
      const [column, from] = inSquares(lane);
      return { column, from, to: from + lane.height / LAYOUT.square };
    })
    .filter(
      ({ column, from, to }) =>
        !under.has(column) || from !== SKY_ROWS || to !== ROWS,
    )
    .map(({ column, from, to }) => laneOf(column, from, to));
}

/** Returns a frame's fuzzballs in the order of their ids. */
function byId(frame: Frame): Frame["fuzzballs"] {
  return [...frame.fuzzballs].sort((a, b) => a.id - b.id);
}

/** Returns the places an effect is drawn at. */
function pointsOf(effect: EffectDraw): readonly Point[] {
  return effect.what === "bolt"
    ? [effect.from, effect.head, effect.to]
    : [effect.at];
}

/** Returns whether a place on the canvas lies on the sky or the tray. */
function onSquares({ x, y }: Point): boolean {
  const { squares } = LAYOUT;
  return (
    x >= squares.x &&
    x <= squares.x + squares.width &&
    y >= squares.y &&
    y <= squares.y + squares.height
  );
}

/**
 * Returns what a state's frame may draw: each fuzzball of the tray in its
 * square, or where the moment has it, each the moment moves out of the
 * tray where it has it, and each of the clump in play's in its square; no
 * effect on the squares but those the moment's own effects
 * draw on an empty board; and no lane lit but a whole column under the
 * clump.
 */
function allowedIn({ game, sample }: State): Drawn {
  const fuzzballs = [
    ...game.tray.flatMap((cell, index) => {
      if (cell === null) return [];
      const track = sample.tracks.get(cell.id);
      const square = squareOf(index, COLUMNS);
      return track
        ? [{ id: cell.id, x: track.look.x, y: track.look.y }]
        : [{ id: cell.id, x: square.x + 0.5, y: square.y + 0.5 }];
    }),
    ...[...sample.tracks]
      .filter(([id]) => !game.tray.some((cell) => cell?.id === id))
      .map(([id, { look }]) => ({ id, x: look.x, y: look.y })),
    ...(game.clump === null ? [] : squaresOf(game.clump)).map((at, place) => ({
      id: clumpFuzzballId(place),
      x: at.x + 0.5,
      y: at.y + 0.5,
    })),
  ].sort((a, b) => a.id - b.id);
  return {
    fuzzballs: fuzzballs.map(({ id, x, y }) => fuzzballAt(id, x, y)),
    effectsOnSquares: drawnIn({ game: EMPTY, sample }).effectsOnSquares,
    strayLanes: [],
  };
}

/** Returns a state of a game at rest, no moment under way. */
function atRest(game: ShownGame): State {
  return { game, sample: AT_REST };
}

/** Returns each step of a player's golden games, a game at rest after each move. */
function goldenStates(player: GoldenPlayer): State[] {
  const states: State[] = [];
  for (const golden of goldenGamesOf(player)) {
    replayGolden(golden, ({ game }) => states.push(atRest(shownGame(game))));
  }
  return states;
}

/**
 * Returns a random state: a pile of a random height, a clump of a random
 * shape and turn where it has room, or none, the game over at times, the
 * meter as full as it may be, and some of the pile moving to places
 * between squares at times, some of that out of the tray.
 */
function randomState(seed: number): State {
  const random = createRandom(seed);
  const pick = <T>(items: readonly T[]): T =>
    itemAt(items, Math.floor(random() * items.length));
  const top = Math.floor(random() * (ROWS + 1));
  let id = 0;
  const tray: Tray = Array.from({ length: COLUMNS * ROWS }, (_, index) => {
    if (squareOf(index, COLUMNS).y < top || random() < 0.3) return null;
    id += 1;
    return { kind: pick(KIND_IDS), id };
  });
  const game = {
    ...newGame(seed),
    tray: [...tray],
    clump: randomClump(tray, random, pick),
    over: random() < 0.15,
    static: Math.floor(random() * (SHAKE_COST + 1)),
  };
  // A moment is under way in a third of the states, moving a tenth of the pile.
  const underWay = random() < 1 / 3;
  const moving = tray.filter(
    (cell): cell is Cell => cell !== null && underWay && random() < 0.1,
  );
  const quarter = (count: number): number =>
    Math.floor(random() * count * 4) / 4;
  const tracks = new Map(
    moving.map((cell): [number, TrackSample] => [
      cell.id,
      {
        kind: cell.kind,
        look: {
          x: quarter(COLUMNS),
          y: quarter(ROWS),
          scaleX: 1,
          scaleY: 1,
          turn: 0,
          alpha: 1,
          lift: 0,
        },
        face: "eep",
      },
    ]),
  );
  const effects = [...tracks].flatMap(([id, { look }]) =>
    effectsAt(look, cellOf(tray, id), random() * 400),
  );
  const parts = partsOf(effects, PINNED_FEEL);
  // Half of those it moves have left the tray, as a wave's cleared fuzzballs do.
  const left = new Set(
    moving.filter(() => random() < 0.5).map((cell) => cell.id),
  );
  const kept = tray.map((cell) => (cell && left.has(cell.id) ? null : cell));
  return {
    game: shownGame({ ...game, tray: kept }),
    sample: { ...AT_REST, tracks, effects, parts },
  };
}

/** Returns the fuzzball of a tray under an id. */
function cellOf(tray: Tray, id: number): Cell {
  const cell = tray.find((found) => found?.id === id);
  if (!cell) throw new Error(`No fuzzball #${String(id)} on the tray.`);
  return cell;
}

/** Returns the effects a moment shows about a fuzzball it moves, where it is, so long under way: static running along its row, sparks, tufts and points. */
function effectsAt(
  at: Place,
  { kind, id }: Cell,
  sinceMs: number,
): LiveEffect[] {
  const row = { x: 0, y: at.y };
  const effects: readonly TimelineEffect[] = [
    {
      what: "bolt",
      atMs: 0,
      ms: 160,
      wave: 0,
      row: Math.floor(at.y),
      from: row,
      to: { ...row, x: COLUMNS },
    },
    { what: "sparks", atMs: 0, ms: 300, at },
    { what: "tufts", atMs: 0, at, kind, id, count: 4 },
    { what: "score", atMs: 0, ms: 800, at, points: 100 },
  ];
  return effects.map((effect) => ({ effect, sinceMs }));
}

/** Returns a clump of a random shape and turn at a random place it has room at, or none if a few tries find none. */
function randomClump(
  tray: Tray,
  random: () => number,
  pick: <T>(items: readonly T[]) => T,
): Clump | null {
  for (let tries = 0; tries < 20; tries += 1) {
    const clump: Clump = {
      shape: pick(SHAPE_IDS),
      turn: pick(TURNS),
      at: {
        x: Math.floor(random() * (COLUMNS + 2)) - 2,
        y: Math.floor(random() * (ROWS + 2)) - 2,
      },
    };
    if (fits(tray, clump)) return clump;
  }
  return null;
}

describe("frameOf(), marking nowhere a clump will land", () => {
  it.each(SCENE_NAMES)("on the design's board %s", (name) => {
    const state = atRest(shownGame(gameOfScene(name)));

    expect(drawnIn(state)).toEqual(allowedIn(state));
  });

  it.each(GOLDEN_PLAYERS)(
    "after every move of the %s player's golden games",
    (player) => {
      const states = goldenStates(player);

      expect(states.map(drawnIn)).toEqual(states.map(allowedIn));
    },
    SIM_TIMEOUT_MS,
  );

  it("in random states of the pile, the clump and the moment", () => {
    const states = Array.from({ length: RANDOM_STATES }, (_, seed) =>
      randomState(seed + 1),
    );

    expect(states.map(drawnIn)).toEqual(states.map(allowedIn));
  });
});
