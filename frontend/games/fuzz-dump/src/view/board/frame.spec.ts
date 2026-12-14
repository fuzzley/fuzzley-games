import { viewport } from "@fz/phaser/testing/pure";
import { newGame } from "../../rules/game/game";
import { shownGame } from "../../rules/game/shown";
import { indexOf } from "@fz/core/grid";
import { COLUMNS } from "../../rules/tray/tray";
import { kindFrame } from "../art/frame_names";
import { AT_PEACE } from "../life/moods";
import { AT_REST } from "../timeline/sample";
import { clumpFuzzballId, frameOf } from "./frame";
import { layoutOf } from "./layout";

describe("frameOf()", () => {
  it("draws a fuzzball at rest under its id, in its kind, at its square's middle", () => {
    const layout = layoutOf(viewport(400, 300, 1));
    const game = newGame(1);
    // The square 2 from the left wall, on the floor.
    game.tray[indexOf({ x: 2, y: 15 }, COLUMNS)] = { kind: "green", id: 7 };

    const frame = frameOf({
      game: shownGame(game),
      layout,
      sample: AT_REST,
      moods: new Map([[7, AT_PEACE]]),
    });

    const { tray, square } = layout;
    expect(frame.fuzzballs).toMatchObject([
      {
        id: 7,
        body: kindFrame("green", "rest"),
        x: tray.x + 2.5 * square,
        y: tray.y + tray.height - square / 2,
      },
    ]);
  });

  it("says of each column's lane whether it is lit", () => {
    const frame = frameOf({
      game: shownGame(newGame(1)),
      layout: layoutOf(viewport(400, 300, 1)),
      sample: AT_REST,
      moods: new Map(),
    });

    expect(frame.lanesLit).toHaveLength(COLUMNS);
  });
});

describe("clumpFuzzballId()", () => {
  it("gives the clump's fuzzballs ids of their own, none a fuzzball at rest takes", () => {
    const ids = [0, 1, 2, 3].map(clumpFuzzballId);

    expect({
      distinct: new Set(ids).size,
      atRest: ids.filter((id) => id >= 1),
    }).toEqual({
      distinct: 4,
      atRest: [],
    });
  });
});
