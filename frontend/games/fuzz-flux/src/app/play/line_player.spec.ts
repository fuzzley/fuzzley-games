import { itemAt } from "@fz/core/records";
import { ELEMENT_RULES, WIND_RULE } from "../../rules/elements/element_rules";
import {
  type LevelInPlay,
  type Move,
  levelDealt,
  movePlayed,
} from "../../rules/run/saved_game";
import { BLUE_LINE, REFUSED, SMALL_LEVELS } from "../../testing/small_levels";
import { LinePlayer } from "./line_player";

const RULES = { elements: ELEMENT_RULES, wind: WIND_RULE };

/** Returns a fresh small level 1 deal. */
function freshLevel(): LevelInPlay {
  return levelDealt(itemAt(SMALL_LEVELS, 0), 1, RULES);
}

describe("LinePlayer", () => {
  it("does nothing when no line is queued", () => {
    const player = new LinePlayer();
    const played: Move[] = [];

    player.step(freshLevel(), false, (move) => {
      played.push(move);
      return freshLevel();
    });

    expect(played).toEqual([]);
  });

  it("plays each move in turn and stops once the line is finished", () => {
    const player = new LinePlayer();
    let current = freshLevel();
    const second: Move = { from: 0, to: 1 };
    const played: Move[] = [];
    player.start([BLUE_LINE, second], current);

    const playMove = (move: Move): LevelInPlay => {
      played.push(move);
      current = { ...current, moves: [...current.moves, move] };
      return current;
    };

    player.step(current, false, playMove);
    player.step(current, false, playMove);
    player.step(current, false, playMove);

    expect(played).toEqual([BLUE_LINE, second]);
  });

  it("drops the line if a fuzzball is held when the board rests", () => {
    const player = new LinePlayer();
    const current = freshLevel();
    const played: Move[] = [];
    player.start([BLUE_LINE], current);

    player.step(current, true, (move) => {
      played.push(move);
      return current;
    });
    player.step(current, false, (move) => {
      played.push(move);
      return current;
    });

    expect(played).toEqual([]);
  });

  it("drops the line if the level in play changed externally", () => {
    const player = new LinePlayer();
    const start = freshLevel();
    const replaced = freshLevel();
    const played: Move[] = [];
    player.start([BLUE_LINE], start);

    player.step(replaced, false, (move) => {
      played.push(move);
      return replaced;
    });

    expect(played).toEqual([]);
  });

  it("drops the line when a move is refused and leaves the level unchanged", () => {
    const player = new LinePlayer();
    const start = freshLevel();
    const played: Move[] = [];
    player.start([REFUSED, BLUE_LINE], start);

    const playMove = (move: Move): LevelInPlay => {
      played.push(move);
      return movePlayed(start, move, RULES).inPlay;
    };

    player.step(start, false, playMove);
    player.step(start, false, playMove);

    expect(played).toEqual([REFUSED]);
  });
});
