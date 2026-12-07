import { itemAt } from "@fz/core/records";
import { type Square, squareOf } from "../../rules/board/cells";
import { ELEMENT_RULES, WIND_RULE } from "../../rules/elements/element_rules";
import { encore } from "../../rules/move/encore";
import { carefulMove } from "../../rules/move/hint";
import { bunchMatesOf, canSwap, goesOff } from "../../rules/move/swap";
import {
  type LevelInPlay,
  levelDealt,
  movePlayed,
} from "../../rules/run/saved_game";
import { starsEarned } from "../../rules/run/stars";
import { BLUE_LINE, REFUSED, SMALL_LEVELS } from "../../testing/small_levels";
import type { Card } from "../../view/run_state";
import { FEEL } from "../../view/timeline/config/feel";
import type { Beats } from "./beats";
import { type BoardHost, BoardSession } from "./board_session";
import { gridOf, windOf } from "./shown";
import { VIEW_KIT } from "./view_kit";

const RULES = { elements: ELEMENT_RULES, wind: WIND_RULE };

/** Creates a standalone {@link BoardSession} wired to one of the small levels for unit tests. */
function makeSession(levelIndex = 1): {
  session: BoardSession;
  inPlay: () => LevelInPlay;
  ring: () => Square | null;
  held: () => number | null;
  beats: () => Beats;
  cardsShown: Card[];
  restCalls: boolean[];
} {
  let current: LevelInPlay = levelDealt(
    itemAt(SMALL_LEVELS, levelIndex),
    1,
    RULES,
  );
  let ring: Square | null = null;
  let held: number | null = null;
  let beats: Beats = {
    goalsLeft: current.game.goalsLeft,
    movesLow: false,
    card: null,
    starsLit: 0,
    wind: windOf(current.level, current.game),
  };
  const cardsShown: Card[] = [];
  const restCalls: boolean[] = [];
  const host: BoardHost = {
    inPlay: () => current,
    grid: () => gridOf(current.game),
    feel: () => FEEL,
    settings: () => ({ speed: "normal", motion: "full" }),
    beats: () => beats,
    setBeats: (next) => {
      beats = next;
    },
    onRing: (square) => {
      ring = square;
    },
    onHeld: (square) => {
      held = square;
    },
    canSwap: (square) =>
      current.game.outcome === "playing" &&
      canSwap(current.game.board, square, RULES.elements),
    goesOff: (square) => goesOff(itemAt(current.game.board.pieces, square)),
    bunchMatesOf: (square) =>
      bunchMatesOf(current.game, square, RULES.elements),
    carefulHint: () => {
      const move = carefulMove(current.game, RULES.elements, RULES.wind);
      if (move === null) return null;
      const { width } = gridOf(current.game);
      return {
        from: squareOf(move.from, width),
        to: squareOf(move.to, width),
      };
    },
    prepareMove: (move) => {
      const { inPlay, record } = movePlayed(current, move, RULES);
      if (record.swap.refused || inPlay.game.outcome === "playing") {
        return { before: current, inPlay, record, cleared: null, card: null };
      }
      if (inPlay.game.outcome === "over") {
        return {
          before: current,
          inPlay,
          record,
          cleared: null,
          card: { what: "over" },
        };
      }
      const stars = starsEarned(inPlay.level.data, inPlay.game.movesLeft);
      return {
        before: current,
        inPlay,
        record,
        cleared: { encore: encore(inPlay.game, RULES.elements).record, stars },
        card: { what: "cleared", stars, spare: inPlay.game.movesLeft },
      };
    },
    commitMove: (_, inPlay) => {
      current = inPlay;
    },
    onCardShown: (card) => {
      cardsShown.push(card);
    },
    onRested: (isHeld) => {
      restCalls.push(isHeld);
    },
  };
  return {
    session: new BoardSession(host),
    inPlay: () => current,
    ring: () => ring,
    held: () => held,
    beats: () => beats,
    cardsShown,
    restCalls,
  };
}

describe("BoardSession", () => {
  it("throws if board accessors are read before useView()", () => {
    const { session } = makeSession();

    expect(() => session.play()).toThrow(/before its view's parts/);
  });

  it("ignores cue(), pause(), hint(), moveRing(), tapSquare(), and resetForLevel() before useView()", () => {
    const { session } = makeSession();

    expect(() => {
      session.cue("button");
      session.pause();
      session.hint();
      session.moveRing({ x: 0, y: 0 });
      session.tapSquare({ x: 0, y: 0 });
      session.resetForLevel();
    }).not.toThrow();
  });

  it("resets a nonzero clock and drops old cues on a fresh useView()", () => {
    const { session } = makeSession();
    session.useView(VIEW_KIT);
    session.tick(250, 0);
    session.cue("button");

    session.useView(VIEW_KIT);

    expect({ clockMs: session.clockMs, cues: session.cues() }).toEqual({
      clockMs: 0,
      cues: [],
    });
  });

  it("keeps cues at or after the clock across resetForLevel()", () => {
    const { session, ring, held } = makeSession();
    session.useView(VIEW_KIT);
    session.tick(100, 0);
    session.cue("button");
    session.tick(200, 0);
    session.cue("button");

    session.resetForLevel();

    expect({
      clockMs: session.clockMs,
      cues: session.cues(),
      ring: ring(),
      held: held(),
    }).toEqual({
      clockMs: 200,
      cues: [{ atMs: 200, sound: "button", cents: 0, volume: 1 }],
      ring: { x: 0, y: 0 },
      held: null,
    });
  });

  it("starts a move timeline, commits the move, and withholds onRested() before restMs", () => {
    const { session, inPlay, restCalls } = makeSession();
    session.useView(VIEW_KIT);

    session.boardCommand({
      what: "swap",
      from: squareOf(BLUE_LINE.from, 5),
      to: squareOf(BLUE_LINE.to, 5),
    });
    session.tick(0, 0);

    expect({
      restMs: session.play().timeline.restMs,
      moves: inPlay().moves.length,
      restCalls,
    }).toEqual({
      restMs: expect.any(Number) as number,
      moves: 1,
      restCalls: [],
    });
    expect(session.play().timeline.restMs).toBeGreaterThan(0);
  });

  it("notifies onRested() once the clock ticks past restMs", () => {
    const { session, restCalls } = makeSession();
    session.useView(VIEW_KIT);
    session.boardCommand({
      what: "swap",
      from: squareOf(BLUE_LINE.from, 5),
      to: squareOf(BLUE_LINE.to, 5),
    });
    const restMs = session.play().timeline.restMs;

    session.tick(restMs + 16, restMs + 16);

    expect(restCalls).toEqual([false]);
  });

  it("marks the active play landed and puts down a held fuzzball on pause()", () => {
    const { session, held } = makeSession();
    session.useView(VIEW_KIT);
    session.tapSquare({ x: 0, y: 0 });
    expect(held()).toBe(0);

    session.pause();

    expect({ landed: session.play().landed, held: held() }).toEqual({
      landed: true,
      held: null,
    });
  });

  it("skips commitMove() for a refused swap while still playing its timeline", () => {
    const { session, inPlay } = makeSession();
    session.useView(VIEW_KIT);

    session.boardCommand({
      what: "swap",
      from: squareOf(REFUSED.from, 5),
      to: squareOf(REFUSED.to, 5),
    });

    expect({
      moves: inPlay().moves.length,
      restMs: session.play().timeline.restMs,
    }).toEqual({
      moves: 0,
      restMs: FEEL.refusedOutMs + FEEL.refusedBackMs,
    });
  });

  it("syncs held on pick-up/put-down and moves the ring via moveRing()", () => {
    const { session, ring, held } = makeSession();
    session.useView(VIEW_KIT);

    session.moveRing({ x: 1, y: 2 });
    session.tapSquare({ x: 1, y: 2 });
    const afterPick = held();
    session.tapSquare({ x: 1, y: 2 });

    expect({ ring: ring(), afterPick, afterPutDown: held() }).toEqual({
      ring: { x: 1, y: 2 },
      afterPick: 11,
      afterPutDown: null,
    });
  });

  it("lands prior move goal counts when interrupted by another play", () => {
    const { session, inPlay, beats } = makeSession();
    session.useView(VIEW_KIT);
    session.boardCommand({
      what: "swap",
      from: squareOf(BLUE_LINE.from, 5),
      to: squareOf(BLUE_LINE.to, 5),
    });
    const beforeInterrupt = beats().goalsLeft;

    session.boardCommand({
      what: "swap",
      from: squareOf(REFUSED.from, 5),
      to: squareOf(REFUSED.to, 5),
    });

    expect(beforeInterrupt).not.toEqual(inPlay().game.goalsLeft);
    expect(beats().goalsLeft).toEqual(inPlay().game.goalsLeft);
  });

  it("advances beats and fires onCardShown() once when a clearing move passes its card beat", () => {
    const { session, beats, cardsShown } = makeSession(0);
    session.useView(VIEW_KIT);
    session.boardCommand({
      what: "swap",
      from: squareOf(BLUE_LINE.from, 5),
      to: squareOf(BLUE_LINE.to, 5),
    });
    const end = session.play().timeline.end!;

    session.tick(end.cardMs + 16, end.cardMs + 16);
    session.tick(end.cardMs + 32, end.cardMs + 32);

    expect({ card: beats().card, cardsShown }).toEqual({
      card: { what: "cleared", stars: 3, spare: 4 },
      cardsShown: [{ what: "cleared", stars: 3, spare: 4 }],
    });
  });

  it("shows a hint timeline and teaching hand on hint() for a teaching level", () => {
    const { session } = makeSession(2);
    session.useView(VIEW_KIT);

    session.hint();

    expect({
      hintPieces: session
        .play()
        .timeline.pieces.some(({ keys }) => Object.keys(keys).length > 0),
      hasHand: session.hand() !== null,
    }).toEqual({
      hintPieces: true,
      hasHand: true,
    });
  });
});
