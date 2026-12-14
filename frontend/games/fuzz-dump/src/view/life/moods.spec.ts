import { indexOf } from "@fz/core/grid";
import { newGame } from "../../rules/game/game";
import { shownGame } from "../../rules/game/shown";
import { stepOf } from "../../rules/play/steps";
import { COLUMNS } from "../../rules/tray/tray";
import { PINNED_FEEL } from "../timeline/feel";
import { playMsOf } from "../timeline/play_ms";
import { createMemory, moodsOf, remember } from "./moods";

describe("moodsOf()", () => {
  it("gives each fuzzball in the tray a mood, by its id", () => {
    const game = newGame(1);
    game.tray[indexOf({ x: 0, y: 15 }, COLUMNS)] = { kind: "red", id: 3 };
    game.tray[indexOf({ x: 1, y: 15 }, COLUMNS)] = { kind: "red", id: 10 };

    const moods = moodsOf(
      shownGame(game),
      createMemory(),
      playMsOf(0),
      PINNED_FEEL,
    );

    expect(new Set(moods.keys())).toEqual(new Set([3, 10]));
  });
});

describe("remember()", () => {
  it("remembers no shake till one comes, whatever else does", () => {
    const memory = createMemory();

    remember(memory, {
      type: "rested",
      record: {
        placed: [{ at: { x: 3, y: 15 }, cell: { kind: "red", id: 1 } }],
        dropped: 0,
        waves: [],
        levelBefore: 1,
        levelAfter: 1,
        over: false,
      },
      at: stepOf(1000),
      busyUntil: stepOf(1200),
    });

    expect(memory.shookAt).toBeNull();
  });
});
