import { RECORDED_GAMES, replay } from "../../testing/replay";

describe("the rules", () => {
  it.each(RECORDED_GAMES)(
    "play $player's recorded game at $speed as it went, to the bit",
    (game) => {
      expect(replay(game)).toEqual(game.marks);
    },
  );
});
