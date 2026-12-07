import { recordOf } from "@fz/core/records";
import {
  type BoardPicture,
  type GameOptions,
  gameFrom,
} from "../../testing/board_picture";
import { BASIC_MOVES } from "../../testing/fixtures/move_fixtures/basic";
import { ELEMENT_MOVES } from "../../testing/fixtures/move_fixtures/elements";
import { findBunches } from "../bunches/find";
import { ELEMENT_IDS } from "../catalog/elements";
import { ELEMENT_RULES } from "../elements/element_rules";
import { MOST_WAVES } from "../tuning";
import { type Swapped, playSwap } from "./swapped";
import { type Rested, playToRest } from "./wave";

/** The move fixtures exercised by this spec. */
const FIXTURES = { ...BASIC_MOVES, ...ELEMENT_MOVES } as const;

/** Returns what a swap does on a game drawn as a picture, throwing where it is refused. */
function swappedOn(
  picture: BoardPicture,
  from: number,
  to: number,
  options: GameOptions = {},
): Swapped {
  const swapped = playSwap(gameFrom(picture, options), from, to, ELEMENT_RULES);
  if (swapped === null) {
    throw new Error("The swap is refused.");
  }
  return swapped;
}

/** Returns the waves a move played by hand plays to rest after its swap. */
function restedAfter(name: keyof typeof FIXTURES): Rested {
  const { picture, options, record } = FIXTURES[name];
  const { game, bunches, setOff } = swappedOn(
    picture,
    record.swap.from,
    record.swap.to,
    options,
  );
  return playToRest(game, bunches, setOff, ELEMENT_RULES);
}

describe("playToRest", () => {
  it("plays no wave where no bunch stands and nothing is set off", () => {
    const game = gameFrom(["bgb", "rbr", "avp"]);

    const rested = playToRest(game, [], [], ELEMENT_RULES);

    expect(rested).toEqual({
      game,
      waves: [],
      counted: recordOf(ELEMENT_IDS, () => 0),
    });
  });

  it("plays each wave the sketch played, numbered from 1, until a fall leaves no bunch", () => {
    const rested = restedAfter("twoWaves");

    expect(rested.waves).toEqual(FIXTURES.twoWaves.record.waves);
  });

  it("leaves the game as the last wave's fall left it, no bunch standing", () => {
    const { game } = restedAfter("twoWaves");

    expect([findBunches(game.board, null), game.nextPieceId]).toEqual([[], 19]);
  });

  it("sets off what the move sets off in its first wave alone", () => {
    const { game, setOff } = swappedOn(
      { pieces: ["bgb", "rbr", "avp"], marks: ["...", ".-.", "..."] },
      4,
      4,
    );

    const { waves } = playToRest(game, [], setOff, ELEMENT_RULES);

    expect(
      waves.map(({ blasts }) =>
        blasts.map(({ what, square, setOffBy }) => [what, square, setOffBy]),
      ),
    ).toEqual([[["dasher-across", 4, null]]]);
  });

  it.each([
    ["cageBunched", "cage"],
    ["sleepyheadBedded", "sleepyhead"],
  ] as const)(
    "counts each element's changes that count over the waves, as in %s",
    (name, element) => {
      const { counted } = restedAfter(name);

      expect(counted).toEqual({
        ...recordOf(ELEMENT_IDS, () => 0),
        [element]: 1,
      });
    },
  );

  it("stops at the most waves a move plays, though a bunch still stands", () => {
    // Every fuzzball let in is blue, so each fall stands up the bunch again.
    const game = gameFrom(["b", "b", "b"], { kinds: ["blue"] });

    const rested = playToRest(
      game,
      findBunches(game.board, null),
      [],
      ELEMENT_RULES,
    );

    expect([
      rested.waves.length,
      rested.waves.at(-1)?.number,
      findBunches(rested.game.board, null).length,
    ]).toEqual([MOST_WAVES, MOST_WAVES, 1]);
  });
});
