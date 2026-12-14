import { createRandom } from "@fz/core/random";
import { newGame } from "../game/game";
import { arrivalsBetween, dealNext, joinArrivals, shapesAt } from "./deal";

describe("shapesAt()", () => {
  it("puts 5 shapes in play at level 1, 7 at level 2 and all 9 from level 3, in the order they join", () => {
    expect([shapesAt(1), shapesAt(2), shapesAt(3), shapesAt(8)]).toEqual([
      ["stick-3", "elbow", "square", "stick-4", "tee"],
      [
        "stick-3",
        "elbow",
        "square",
        "stick-4",
        "tee",
        "hook-right",
        "hook-left",
      ],
      [
        "stick-3",
        "elbow",
        "square",
        "stick-4",
        "tee",
        "hook-right",
        "hook-left",
        "zigzag-right",
        "zigzag-left",
      ],
      [
        "stick-3",
        "elbow",
        "square",
        "stick-4",
        "tee",
        "hook-right",
        "hook-left",
        "zigzag-right",
        "zigzag-left",
      ],
    ]);
  });
});

describe("arrivalsBetween()", () => {
  it.each([
    [1, 2, ["hook-right", "hook-left"]],
    [2, 3, ["zigzag-right", "zigzag-left"]],
    [1, 3, ["hook-right", "hook-left", "zigzag-right", "zigzag-left"]],
    [1, 1, []],
    [3, 6, []],
  ])("brings in, from level %i to %i, %j", (before, after, shapes) => {
    expect(arrivalsBetween(before, after)).toEqual(shapes);
  });
});

describe("dealNext()", () => {
  it("draws a shape from a crowd of 2 shapes or more, and takes it out of the crowd", () => {
    const game = newGame(3);
    game.crowd = ["tee", "elbow", "tee"];

    const dealt = dealNext(game);

    expect([dealt, ...game.crowd].sort()).toEqual(["elbow", "tee", "tee"]);
  });

  it("has a new set join a crowd of one shape before it draws", () => {
    const game = newGame(3);
    game.level = 2;
    game.crowd = ["tee", "tee"];

    const dealt = dealNext(game);

    expect([dealt, ...game.crowd].sort()).toEqual(
      ["tee", "tee", ...shapesAt(2)].sort(),
    );
  });

  it("has a set join an empty crowd", () => {
    const game = newGame(3);
    game.crowd = [];

    const dealt = dealNext(game);

    expect([dealt, ...game.crowd].sort()).toEqual([...shapesAt(1)].sort());
  });

  it("draws by place with the seed's next number, as the sketch's deal does, counting it", () => {
    const crowd = ["stick-3", "elbow", "square", "stick-4"] as const;
    const game = newGame(3);
    game.crowd = [...crowd];
    const random = createRandom(3);
    random();
    random();
    const place = Math.floor(random() * crowd.length);

    const dealt = dealNext(game);

    expect({ dealt, draws: game.draws }).toEqual({
      dealt: crowd[place],
      draws: 3,
    });
  });
});

describe("joinArrivals()", () => {
  it("has the shapes a game's level brought join its crowd", () => {
    const game = newGame(3);
    game.crowd = ["tee"];
    game.level = 3;

    joinArrivals(game, 2);

    expect(game.crowd).toEqual(["tee", "zigzag-right", "zigzag-left"]);
  });
});
