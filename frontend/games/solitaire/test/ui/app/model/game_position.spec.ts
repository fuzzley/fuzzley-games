// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { packState, unpackState } from "@fz/game-ui/bug_report";
import { installCompressionStreams } from "@fz/game-ui/testing";
import { KlondikeGame } from "@/games/klondike/klondike_game";
import type { AppliedMove } from "@/engine/tableau/moves/move";
import {
  POSITION_TAG,
  readGamePosition,
  reportedPosition,
  type GamePosition,
} from "@/ui/app/model/game_position";

/** Returns the position of a Klondike game dealt and drawn from once. */
function position(): GamePosition {
  const game = new KlondikeGame();
  game.startNewGame();
  game.drawCardsFromStock();
  return {
    gameId: "klondike",
    options: { drawCount: 3 },
    snapshot: game.snapshot(),
  };
}

/** A Klondike game by Draw 1, the ace of hearts drawn from the stock. */
const DRAWN: GamePosition = {
  gameId: "klondike",
  options: { drawCount: 1 },
  snapshot: {
    piles: [
      { id: "stock", cards: [{ id: "spades-king", faceUp: false }] },
      { id: "waste", cards: [{ id: "hearts-ace", faceUp: true }] },
    ],
    score: 5,
    history: [
      {
        kind: "draw",
        transfers: [
          {
            cardIds: ["hearts-ace"],
            fromPileId: "stock",
            toPileId: "waste",
            faceUpBefore: false,
          },
        ],
        scoreDelta: 5,
        flippedCardIds: ["hearts-ace"],
      },
    ],
    deal: ["spades-king", "hearts-ace"],
  },
};

/**
 * {@link DRAWN} as the Solitaire Collection packed it before every game's
 * reports were shared, with its own codec.
 */
const FILED =
  "fs1.H4sIAAAAAAAAA22QsW7DMAxE_-VmZcjQRWOTJVuXToUHwqJiwYokiAyCwvC_F7KdwkG7HvnujpxwpRtfHCzGmJMLI8MgFw05CewEV-lxyveksMfZQBIVGbK2UQmRBfZrQmi8aO5HGPRU3V4u5FgOY0hXGHjq-bPAeorCczebbetBovwXHpiqyoF63rFa7w3tDKTPlWHfDIYgmuv3Qo4hNbY1h4FWSuK5rq7N_7Ik7L07A1_z7SPE9RXPUzT_Ss-Ca4l39kvydsbW5MxRaanjYyiF3en_tAY4ptj01_e8bM0_5pBSFp0BAAA";

describe("a reported game's position", () => {
  // The packing entry is Angular's, so this runs in a page, which has no
  // compression streams of its own.
  installCompressionStreams();

  it("reads back as it was packed", async () => {
    const original = position();

    const read = readGamePosition(
      await unpackState(POSITION_TAG, await packState(POSITION_TAG, original)),
    );

    expect(read).toEqual(original);
  });

  it("reads back from a report filed before the reports were shared", async () => {
    const read = readGamePosition(await unpackState(POSITION_TAG, FILED));

    expect(read).toEqual(DRAWN);
  });

  it("refuses a position that names no game", () => {
    expect(() => readGamePosition({})).toThrow(/position\.gameId is not text/);
  });

  it("refuses a position whose snapshot is malformed", () => {
    const malformed = { ...position(), snapshot: { score: "high" } };

    expect(() => readGamePosition(malformed)).toThrow(
      /position\.snapshot\.piles is not a list/,
    );
  });
});

/** Returns a draw of one card from the stock to the waste. */
function draw(cardId: string): AppliedMove {
  return {
    kind: "draw",
    transfers: [
      {
        cardIds: [cardId],
        fromPileId: "stock",
        toPileId: "waste",
        faceUpBefore: false,
      },
    ],
    scoreDelta: 0,
    flippedCardIds: [cardId],
  };
}

/** {@link DRAWN} with three draws to undo, oldest first. */
const DRAWN_THRICE: GamePosition = {
  ...DRAWN,
  snapshot: {
    ...DRAWN.snapshot,
    history: [draw("hearts-ace"), draw("spades-king"), draw("hearts-ace")],
  },
};

describe("reportedPosition", () => {
  it("sums up the score and the moves, over the position whole", () => {
    expect(reportedPosition(DRAWN_THRICE)).toMatchObject({
      summary: "Score 5 · 3 moves",
      value: DRAWN_THRICE,
    });
  });

  it("shrinks by as many undo steps as it has", () => {
    expect(reportedPosition(DRAWN_THRICE).trim?.most).toBe(3);
  });

  it("keeps the newest undo steps, and says how many of them", () => {
    const [, second, third] = DRAWN_THRICE.snapshot.history;

    expect(reportedPosition(DRAWN_THRICE).trim?.at(2)).toEqual({
      value: {
        ...DRAWN_THRICE,
        snapshot: { ...DRAWN_THRICE.snapshot, history: [second, third] },
      },
      note: "2 of 3 undo steps",
    });
  });

  it("keeps the board alone, with no undo steps, at its smallest", () => {
    expect(reportedPosition(DRAWN_THRICE).trim?.at(0)).toEqual({
      value: { ...DRAWN_THRICE, snapshot: { ...DRAWN.snapshot, history: [] } },
      note: "0 of 3 undo steps",
    });
  });

  it("can't shrink a position with no undo steps", () => {
    const dealt = { ...DRAWN, snapshot: { ...DRAWN.snapshot, history: [] } };

    expect(reportedPosition(dealt)).toEqual({
      summary: "Score 5 · 0 moves",
      value: dealt,
    });
  });
});
